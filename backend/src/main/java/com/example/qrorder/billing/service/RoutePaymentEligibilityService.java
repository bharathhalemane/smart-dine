package com.example.qrorder.billing.service;

import com.example.qrorder.billing.config.DevPaymentProperties;
import com.example.qrorder.billing.config.PlatformRazorpayProperties;
import com.example.qrorder.payout.model.HotelPayoutAccount;
import com.example.qrorder.payout.model.RouteOnboardingStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;


@Service
public class RoutePaymentEligibilityService {
    
    private static final Logger log = LoggerFactory.getLogger(RoutePaymentEligibilityService.class);

    private final MongoTemplate mongo;
    private final PlatformRazorpayProperties platform;
    private final boolean devOnlineWithoutRoute;

    public RoutePaymentEligibilityService(
            MongoTemplate mongo,
            PlatformRazorpayProperties platform,
            DevPaymentProperties dev,
            Environment environment){
        this.mongo = mongo;
        this.platform = platform;
        this.devOnlineWithoutRoute = dev.onlineWithoutRoute();
        if(devOnlineWithoutRoute){
            if(!environment.acceptsProfiles(Profiles.of("dev"))){
                throw new IllegalStateException(
                        "app.payments.dev.online-without-route is only allowed with the 'dev' profile"
                );
            }
            log.warn("DEV ONLY: online payment is offered without a Route payout account. Money will NOT be transferred to restaurants.");
        }
    }

    public boolean isActive(String hotelId) {
        if (!platform.enabled()) {
            return false;
        }
        if(devOnlineWithoutRoute){
            return true;
        }

        HotelPayoutAccount account = mongo.findOne(
                Query.query(Criteria.where("hotelId").is(hotelId)),
                HotelPayoutAccount.class);

        return account != null
                && account.getOnboardingStatus() == RouteOnboardingStatus.ACTIVATED
                && "activated".equalsIgnoreCase(account.getProviderActivationStatus())
                && hasText(account.getOnboardingLinkedAccountId())
                && account.getOnboardingLinkedAccountId()
                .equals(account.getLinkedAccountId())
                && hasText(account.getRouteProductId());
    }

    private static boolean hasText(String value){
        return value != null && !value.isBlank();
    }

}
    
    