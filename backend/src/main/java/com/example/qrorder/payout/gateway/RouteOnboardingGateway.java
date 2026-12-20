package com.example.qrorder.payout.gateway;

import com.example.qrorder.billing.provider.ProviderCredentials;
import com.example.qrorder.payout.dto.StartRouteOnboardingRequest;
import com.example.qrorder.payout.model.RouteOnboardingRequirement;

public interface RouteOnboardingGateway {

    record LinkedAccountResult(String linkedAccountId, String status){}

    record StakeholderResult(String stakeholderId) {}

    record ProductResult(
            String productId,
            String activationStatus,
            java.util.List<RouteOnboardingRequirement> requirements){}

    LinkedAccountResult createLinkedAccount(
            ProviderCredentials credentials,
            String referenceId,
            StartRouteOnboardingRequest request
    );

    StakeholderResult createStakeholder(
            ProviderCredentials credentials,
            String linkedAccountId,
            StartRouteOnboardingRequest.Owner owner
    );

    ProductResult requestRouteProduct(
            ProviderCredentials credentials,
            String linkedAccountId
    );

    ProductResult updateRouteSettlement(
            ProviderCredentials credentials,
            String linkedAccountId,
            String productId,
            StartRouteOnboardingRequest.SettlementAccount settlementAccount
    );

    void updateLinkedAccount(
            ProviderCredentials credentials,
            String linkedAccountId,
            StartRouteOnboardingRequest request);

    void updateStakeholder(
            ProviderCredentials credentials,
            String linkedAccountId,
            String stakeholderId,
            StartRouteOnboardingRequest.Owner owner);
}
    
    