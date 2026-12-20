package com.example.qrorder.payout.service;

import com.example.qrorder.billing.config.PlatformRazorpayProperties;
import com.example.qrorder.common.error.DomainException;
import com.example.qrorder.common.error.ErrorCode;
import com.example.qrorder.payout.dto.RouteOnboardingView;
import com.example.qrorder.payout.dto.StartRouteOnboardingRequest;
import com.example.qrorder.payout.gateway.RouteGateway;
import com.example.qrorder.payout.gateway.RouteOnboardingGateway;
import com.example.qrorder.payout.model.HotelPayoutAccount;
import com.example.qrorder.payout.model.RouteOnboardingRequirement;
import com.example.qrorder.payout.model.RouteOnboardingStatus;
import com.example.qrorder.tenancy.context.TenantContext;
import com.example.qrorder.tenancy.model.HotelRole;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Consumer;
import java.util.function.Supplier;

@Service
public class RouteOnboardingService {

    private static final Duration STEP_LEASE = Duration.ofMinutes(2);

    private final MongoTemplate mongo;
    private final RouteOnboardingGateway gateway;
    private final PlatformRazorpayProperties platform;
    private final Clock clock;

    public RouteOnboardingService(
            MongoTemplate mongo,
            RouteOnboardingGateway gateway,
            PlatformRazorpayProperties platform,
            Clock clock){
        this.mongo = mongo;
        this.gateway = gateway;
        this.platform = platform;
        this.clock = clock;
    }

    public RouteOnboardingView start(
            TenantContext tenant,
            StartRouteOnboardingRequest request){

        tenant.requireAnyRole(HotelRole.OWNER);

        if(!request.routeTermsAccepted()){
            throw new DomainException(ErrorCode.VALIDATION_FAILED, "Accept the Razorpay Route terms before continuing");
        }

        if(!platform.enabled()){
            throw DomainException.conflict("Configure the platform Razorpay keys and webhook secret first");
        }

        ensureOnboardingRecord(tenant);
        normalizeLegacyRecord(tenant.hotelId());

        for(int step = 0; step < 8; step++){
            HotelPayoutAccount account = load(tenant.hotelId());
            RouteOnboardingStatus status = account.getOnboardingStatus();

            if(status == null){
                return RouteOnboardingView.from(account);
            }

            switch (status){
                case READY_TO_CREATE_ACCOUNT -> {
                    if(!claim(
                            tenant,
                            RouteOnboardingStatus.READY_TO_CREATE_ACCOUNT,
                            RouteOnboardingStatus.CREATING_ACCOUNT)){
                        continue;
                    }

                    callStage(
                            tenant.hotelId(),
                            RouteOnboardingStatus.CREATING_ACCOUNT,
                            RouteOnboardingStatus.READY_TO_CREATE_ACCOUNT,
                            () -> gateway.createLinkedAccount(
                                    platform.credentials(),
                                    account.getOnboardingReferenceId(),
                                    request),
                            result -> complete(
                                    tenant,
                                    RouteOnboardingStatus.CREATING_ACCOUNT,
                                    new Update()
                                            .set("onboardingLinkedAccountId", result.linkedAccountId())
                                            .set("providerAccountStatus", result.status())
                                            .set("onboardingStatus", RouteOnboardingStatus.ACCOUNT_CREATED)));
                }

                case ACCOUNT_CREATED -> {
                    if(!claim(
                            tenant,
                            RouteOnboardingStatus.ACCOUNT_CREATED,
                            RouteOnboardingStatus.CREATING_STAKEHOLDER)){
                        continue;
                    }

                    String linkedAccountId = account.getOnboardingLinkedAccountId();

                    callStage(
                            tenant.hotelId(),
                            RouteOnboardingStatus.CREATING_STAKEHOLDER,
                            RouteOnboardingStatus.ACCOUNT_CREATED,
                            () -> gateway.createStakeholder(
                                    platform.credentials(),
                                    linkedAccountId,
                                    request.owner()),
                            result -> complete(
                                    tenant,
                                    RouteOnboardingStatus.CREATING_STAKEHOLDER,
                                    new Update()
                                            .set("onboardingStakeholderId", result.stakeholderId())
                                            .set("onboardingStatus", RouteOnboardingStatus.STAKEHOLDER_CREATED)));
                }

                case STAKEHOLDER_CREATED -> {
                    if(!claim(
                            tenant,
                            RouteOnboardingStatus.STAKEHOLDER_CREATED,
                            RouteOnboardingStatus.REQUESTING_ROUTE_PRODUCT)){
                        continue;
                    }

                    String linkedAccountId = account.getOnboardingLinkedAccountId();
                    callStage(
                            tenant.hotelId(),
                            RouteOnboardingStatus.REQUESTING_ROUTE_PRODUCT,
                            RouteOnboardingStatus.STAKEHOLDER_CREATED,
                            () -> gateway.requestRouteProduct(
                                    platform.credentials(),
                                    linkedAccountId),
                            result -> complete(
                                    tenant,
                                    RouteOnboardingStatus.REQUESTING_ROUTE_PRODUCT,
                                    new Update().set("routeProductId", result.productId())
                                            .set("providerActivationStatus", result.activationStatus())
                                            .set("onboardingStatus", RouteOnboardingStatus.ROUTE_REQUESTED)));
                }

                case ROUTE_REQUESTED -> {
                    if(!claim(
                            tenant,
                            RouteOnboardingStatus.ROUTE_REQUESTED,
                            RouteOnboardingStatus.UPDATING_SETTLEMENT)){
                        continue;
                    }

                    String linkedAccountId = account.getOnboardingLinkedAccountId();
                    String productId = account.getRouteProductId();

                    callStage(
                            tenant.hotelId(),
                            RouteOnboardingStatus.UPDATING_SETTLEMENT,
                            RouteOnboardingStatus.ROUTE_REQUESTED,
                            () -> gateway.updateRouteSettlement(
                                    platform.credentials(),
                                    linkedAccountId,
                                    productId,
                                    request.settlementAccount()),
                            result -> {
                                RouteOnboardingStatus finalStatus = activationStatus(result.activationStatus());

                                Update update = new Update()
                                        .set("providerActivationStatus", result.activationStatus())
                                        .set("onboardingStatus", finalStatus);

                                if(finalStatus == RouteOnboardingStatus.ACTIVATED){
                                    update.set("linkedAccountId", linkedAccountId);
                                }

                                complete(
                                        tenant,
                                        RouteOnboardingStatus.UPDATING_SETTLEMENT,
                                        update);
                            });
                }

                case CREATING_ACCOUNT,
                     CREATING_STAKEHOLDER,
                     REQUESTING_ROUTE_PRODUCT,
                     UPDATING_SETTLEMENT,
                     RESUBMITTING_CLARIFICATION -> {
                    Instant lockUntil = account.getOnboardingLockUntil();

                    if(lockUntil != null && lockUntil.isAfter(clock.instant())){
                        return RouteOnboardingView.from(account)
                                .withMessage("A Route onboarding step is currently in progress.");
                    }

                    markManualReview(
                            tenant.hotelId(),
                            status,
                            "A server stopped during a Razorpay request. Check the Razorpay dashboard before retrying.");

                    return RouteOnboardingView.from(load(tenant.hotelId()));
                }

                case UNDER_REVIEW,
                     NEEDS_CLARIFICATION,
                     ACTIVATED,
                     SUSPENDED,
                     NEEDS_MANUAL_REVIEW,
                     MANUALLY_LINKED -> {
                    return RouteOnboardingView.from(account);
                }
            }
        }

        return RouteOnboardingView.from(load(tenant.hotelId())).withMessage("Onboarding progress was saved. Reload the status to continue.");
    }

    private void markManualReview(
            String hotelId,
            RouteOnboardingStatus inProgress,
            String message) {
        mongo.updateFirst(
                Query.query(Criteria.where("hotelId").is(hotelId)
                        .and("onboardingStatus").is(inProgress)),
                new Update()
                        .set("onboardingStatus", RouteOnboardingStatus.NEEDS_MANUAL_REVIEW)
                        .set("onboardingLastError", shortMessage(message))
                        .set("onboardingUpdatedAt", clock.instant())
                        .unset("onboardingLockUntil"),
                HotelPayoutAccount.class);
    }

    private void complete(
            TenantContext tenant,
            RouteOnboardingStatus inProgress,
            Update update) {

        Instant now = clock.instant();
        update.set("onboardingUpdatedAt", now)
                .set("onboardingUpdatedBy", tenant.userId())
                .unset("onboardingLockUntil")
                .unset("onboardingLastError");

        long matched = mongo.updateFirst(
                Query.query(Criteria.where("hotelId").is(tenant.hotelId())
                        .and("onboardingStatus").is(inProgress)),
                update,
                HotelPayoutAccount.class).getMatchedCount();
        if(matched ==0){
            throw DomainException.conflict("Onboarding state changed. Reload the payout setup status.");
        }
    }

    private <T> void callStage(
            String hotelId,
            RouteOnboardingStatus inProgress,
            RouteOnboardingStatus retryStatus,
            Supplier<T> providerCall,
            Consumer<T> saveSuccess) {

        final T result;
        try{
            result = providerCall.get();
        }catch (RouteGateway.Rejected rejected){
            restoreForRetry(
                    hotelId,
                    inProgress,
                    retryStatus,
                    rejected.getMessage());

            throw new DomainException(
                    ErrorCode.VALIDATION_FAILED,
                    "Razorpay rejected onboarding data: " + shortMessage(rejected.getMessage()));
        }catch (RouteGateway.Unreachable unreachable){
            restoreForRetry(
                    hotelId,
                    inProgress,
                    retryStatus,
                    "Razorpay could not be reached; safe to retry.");

            throw DomainException.conflict("Razorpay could not be reached. Retry the onboarding request.");
        }catch(RouteGateway.Uncertain uncertain){
            markManualReview(
                    hotelId,
                    inProgress,
                    "Razorpay may have received the request. Check its dashboard before retrying."
            );

            throw DomainException.conflict("Razorpay's response was uncertain. Check the Razorpay dashboard before retrying.");

        }
        saveSuccess.accept(result);
    }

    private static String shortMessage(String value) {
        if(value == null || value.isBlank()){
            return "Razorpay onboarding request failed.";
        }
        return value.length() > 240 ? value.substring(0, 240) : value;
    }

    private static RouteOnboardingStatus activationStatus(String status){
        if(status == null){
            return RouteOnboardingStatus.UNDER_REVIEW;
        }

        return switch (status.strip().toLowerCase(Locale.ROOT)){
            case "activated" -> RouteOnboardingStatus.ACTIVATED;
            case "needs_clarification" -> RouteOnboardingStatus.NEEDS_CLARIFICATION;
            case "suspended" -> RouteOnboardingStatus.SUSPENDED;
            default -> RouteOnboardingStatus.UNDER_REVIEW;
        };
    }

    private void restoreForRetry(
            String hotelId,
            RouteOnboardingStatus inProgress,
            RouteOnboardingStatus retryStatus,
            String message) {

        mongo.updateFirst(
                Query.query(Criteria.where("hotelId").is(hotelId)
                .and("onboardingStatus").is(inProgress)),
        new Update()
                .set("onboardingStatus", retryStatus)
                .set("onboardingLastError", shortMessage(message))
                .set("onboardingUpdatedAt", clock.instant())
                .unset("onboardingLockUntil"),
        HotelPayoutAccount.class);
    }


    private boolean claim(
            TenantContext tenant,
            RouteOnboardingStatus expected,
            RouteOnboardingStatus inProgress) {

        Instant now = clock.instant();

        HotelPayoutAccount claimed = mongo.findAndModify(
                Query.query(Criteria.where("hotelId").is(tenant.hotelId())
                        .and("onboardingStatus").is(expected)),
                        new Update()
                                .set("onboardingStatus",inProgress)
                                .set("onboardingLockUntil", now.plus(STEP_LEASE))
                                .set("onboardingUpdatedAt", now)
                                .set("onboardingUpdatedBy", tenant.userId()),
                FindAndModifyOptions.options().returnNew(true),
                HotelPayoutAccount.class);

        return claimed != null;
    }


    private HotelPayoutAccount load(String hotelId) {
        HotelPayoutAccount account = mongo.findOne(
                Query.query(Criteria.where("hotelId").is(hotelId)),
                HotelPayoutAccount.class);

        if(account == null) throw DomainException.notFound("Payout account");

        return account;
    }

    private void ensureOnboardingRecord(TenantContext tenant) {
        Instant now = clock.instant();
        String referenceId = "route-hotel-" + tenant.hotelId();

        Update initial = new Update()
                .setOnInsert("hotelId", tenant.hotelId())
                .setOnInsert("onboardingReferenceId", referenceId)
                .setOnInsert("onboardingStatus", RouteOnboardingStatus.READY_TO_CREATE_ACCOUNT)
                .setOnInsert("onboardingRequestedBy", tenant.userId())
                .setOnInsert("onboardingUpdatedBy", tenant.userId())
                .setOnInsert("onboardingTermsAcceptedAt", now)
                .setOnInsert("onboardingStartedAt", now)
                .setOnInsert("onboardingUpdatedAt", now);

        try{
            mongo.upsert(
                    Query.query(Criteria.where("hotelId").is(tenant.hotelId())),
                    initial,
                    HotelPayoutAccount.class);
        }catch(DuplicateKeyException raced){

        }
    }

    private void normalizeLegacyRecord(String hotelId){
        HotelPayoutAccount account = load(hotelId);

        if(account.getOnboardingStatus() == null && account.getLinkedAccountId() != null && !account.getLinkedAccountId().isBlank()){
            return;
        }

        if(account.getOnboardingStatus() == null){
            mongo.updateFirst(
                    Query.query(Criteria.where("hotelId").is(hotelId).and("onboardingStatus").is(null)),
                    new Update()
                            .set("onboardingStatus", RouteOnboardingStatus.READY_TO_CREATE_ACCOUNT)
                            .set("onboardingUpdatedAt", clock.instant()),
                    HotelPayoutAccount.class);
        }
    }

    public RouteOnboardingView get(TenantContext tenant){
        tenant.requireAnyRole(HotelRole.OWNER);;

        HotelPayoutAccount account = mongo.findOne(
                Query.query(Criteria.where("hotelId").is(tenant.hotelId())),
                HotelPayoutAccount.class);

        return account == null ? RouteOnboardingView.notStarted(tenant.hotelId()) : RouteOnboardingView.from(account);
    }

    public void handleWebhook(
            String event,
            String linkedAccountId,
            String productId,
            String providerActivationStatus,
            List<RouteOnboardingRequirement> requirements){

        RouteOnboardingStatus nextStatus = switch (event) {
            case "product.route.under_review" -> RouteOnboardingStatus.UNDER_REVIEW;
            case "product.route.needs_clarification" -> RouteOnboardingStatus.NEEDS_CLARIFICATION;
            case "product.route.activated" -> RouteOnboardingStatus.ACTIVATED;
            default -> null;
        };

        if(nextStatus == null){
            return;
        }

        if(linkedAccountId == null || linkedAccountId.isBlank()){
            throw new DomainException(
                    ErrorCode.VALIDATION_FAILED,
                    "Route webhook is missing the linked account ID"
            );
        }

        String effectiveProviderStatus = providerActivationStatus == null || providerActivationStatus.isBlank()
                ? event.substring("product.route.".length()) : providerActivationStatus;

        Criteria criteria = Criteria.where("onboardingLinkedAccountId").is(linkedAccountId);

        if(nextStatus != RouteOnboardingStatus.ACTIVATED){
            criteria.and("onboardingStatus").ne(RouteOnboardingStatus.ACTIVATED);
        }

        Update update = new Update()
                .set("onboardingStatus", nextStatus)
                .set("providerActivationStatus", effectiveProviderStatus)
                .set("onboardingUpdatedAt", clock.instant())
                .set("onboardingRequirements", nextStatus == RouteOnboardingStatus.NEEDS_CLARIFICATION && requirements != null ? List.copyOf(requirements) : List.of())
                .unset("onboardingLockUntil");

        if(productId != null && !productId.isBlank()){
            update.set("routeProductId", productId);
        }

        if(nextStatus == RouteOnboardingStatus.ACTIVATED){
            update.set("linkedAccountId", linkedAccountId)
                    .unset("onboardingLastError");
        }else if(nextStatus == RouteOnboardingStatus.NEEDS_CLARIFICATION){
            update.set("onboardingLastError",
                    "Razorpay needs more information. Check the Route onboarding details.");
        }else{
            update.unset("onboardingLastError");
        }

        mongo.updateFirst(
                Query.query(criteria),
                update,
                HotelPayoutAccount.class
        );
    }

    public RouteOnboardingView resubmitClarification(
            TenantContext tenant,
            StartRouteOnboardingRequest request){
        tenant.requireAnyRole(HotelRole.OWNER);

        if(!request.routeTermsAccepted()){
            throw new DomainException(
                    ErrorCode.VALIDATION_FAILED,
                    "Accept the Razorpay Route terms before continuing");
        }

        if(!platform.enabled()){
            throw DomainException.conflict("Configure the platform Razorpay keys and webhook secret first");
        }

        HotelPayoutAccount account = load(tenant.hotelId());

        if(account.getOnboardingStatus() != RouteOnboardingStatus.NEEDS_CLARIFICATION){
            throw DomainException.conflict("This payout account is not waiting for clarification");
        }

        String linkedAccountId = account.getOnboardingLinkedAccountId();
        String stakeholderId = account.getOnboardingStakeholderId();
        String productId = account.getRouteProductId();

        if(isBlank(linkedAccountId) || isBlank(stakeholderId) || isBlank(productId)){
            throw DomainException.conflict("This existing Route account is missing onboarding IDs. Contact an administrator.");
        }

        if(!claim(
                tenant,
                RouteOnboardingStatus.NEEDS_CLARIFICATION,
                RouteOnboardingStatus.RESUBMITTING_CLARIFICATION)){
            return RouteOnboardingView.from(load(tenant.hotelId()))
                    .withMessage("The onboarding status changed. Reload and try again.");
        }

        callStage(
                tenant.hotelId(),
                RouteOnboardingStatus.RESUBMITTING_CLARIFICATION,
                RouteOnboardingStatus.NEEDS_CLARIFICATION,
                () -> {
                    gateway.updateLinkedAccount(
                            platform.credentials(), linkedAccountId, request);
                    return Boolean.TRUE;
                },
                ignored -> {});

        callStage(
                tenant.hotelId(),
                RouteOnboardingStatus.RESUBMITTING_CLARIFICATION,
                RouteOnboardingStatus.NEEDS_CLARIFICATION,
                () -> {
                    gateway.updateStakeholder(
                            platform.credentials(),
                            linkedAccountId,
                            stakeholderId,
                            request.owner());
                    return Boolean.TRUE;
                },
                ignored -> {});

        AtomicReference<RouteOnboardingGateway.ProductResult> productResult = new AtomicReference<>();

        callStage(
                tenant.hotelId(),
                RouteOnboardingStatus.RESUBMITTING_CLARIFICATION,
                RouteOnboardingStatus.NEEDS_CLARIFICATION,
                () -> gateway.updateRouteSettlement(
                        platform.credentials(),
                        linkedAccountId,
                        productId,
                        request.settlementAccount()),
                productResult::set);

        RouteOnboardingGateway.ProductResult result = productResult.get();

        if(result == null){
            throw DomainException.conflict("Razorpay did not return the updated Route status");
        }

        RouteOnboardingStatus nextStatus = activationStatus(result.activationStatus());

        Update update = new Update()
                .set("onboardingStatus", nextStatus)
                .set("providerActivationStatus", result.activationStatus())
                .set("onboardingRequirements", result.requirements() == null ? List.of() : result.requirements());

        if(nextStatus == RouteOnboardingStatus.ACTIVATED){
            update.set("linkedAccountId", linkedAccountId);
        }

        complete(tenant, RouteOnboardingStatus.RESUBMITTING_CLARIFICATION, update);
        return RouteOnboardingView.from(load(tenant.hotelId()));
    }

    private static boolean isBlank(String value){
        return value == null || value.isBlank();
    }
}
    
    