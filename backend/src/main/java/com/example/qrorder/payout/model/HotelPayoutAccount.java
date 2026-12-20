package com.example.qrorder.payout.model;

import java.time.Instant;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/** The Razorpay linked account (acc_...) the platform sends a hotel's share to. */
@Document("payoutAccounts")
public class HotelPayoutAccount {

    @Id
    private String id;

    @Indexed(unique = true)
    private String hotelId;

    private String linkedAccountId;

    private String onboardingLinkedAccountId;
    private String onboardingReferenceId;
    private String onboardingStakeholderId;
    private String routeProductId;
    private String providerAccountStatus;
    private String providerActivationStatus;
    private RouteOnboardingStatus onboardingStatus;
    private String onboardingLastError;
    private String onboardingRequestedBy;
    private String onboardingUpdatedBy;
    private Instant onboardingTermsAcceptedAt;
    private Instant onboardingStartedAt;
    private Instant onboardingUpdatedAt;
    private Instant onboardingLockUntil;

    private String updatedBy;
    private Instant updatedAt;

    private List<RouteOnboardingRequirement> onboardingRequirements = List.of();

    protected HotelPayoutAccount() {}

    public List<RouteOnboardingRequirement> getOnboardingRequirements() {
        return onboardingRequirements == null ? List.of() : onboardingRequirements;
    }


    public String getId() { return id; }
    public String getHotelId() { return hotelId; }
    public String getLinkedAccountId() { return linkedAccountId; }
    public String getOnboardingLinkedAccountId() { return onboardingLinkedAccountId; }
    public String getOnboardingReferenceId() { return onboardingReferenceId; }
    public String getOnboardingStakeholderId() { return onboardingStakeholderId; }
    public String getRouteProductId() { return routeProductId; }
    public String getProviderAccountStatus() { return providerAccountStatus; }
    public String getProviderActivationStatus() { return providerActivationStatus; }
    public RouteOnboardingStatus getOnboardingStatus() { return onboardingStatus; }
    public String getOnboardingLastError() { return onboardingLastError; }
    public String getOnboardingRequestedBy() { return onboardingRequestedBy; }
    public String getOnboardingUpdatedBy() { return onboardingUpdatedBy; }
    public Instant getOnboardingTermsAcceptedAt(){ return onboardingTermsAcceptedAt; }
    public Instant getOnboardingStartedAt(){ return onboardingStartedAt; }
    public Instant getOnboardingUpdatedAt(){ return onboardingUpdatedAt; }
    public Instant getOnboardingLockUntil(){ return onboardingLockUntil; }
    public String getUpdatedBy() { return updatedBy; }
    public Instant getUpdatedAt() { return updatedAt; }
}