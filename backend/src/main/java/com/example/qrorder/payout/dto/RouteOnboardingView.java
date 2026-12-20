package com.example.qrorder.payout.dto;

import com.example.qrorder.payout.model.HotelPayoutAccount;
import com.example.qrorder.payout.model.RouteOnboardingRequirement;
import com.example.qrorder.payout.model.RouteOnboardingStatus;

import java.time.Instant;
import java.util.List;

public record RouteOnboardingView (
        String hotelId,
        String linkedAccountId,
        RouteOnboardingStatus status,
        String providerActivationStatus,
        String message,
        Instant startedAt,
        Instant updatedAt,
        List<RouteOnboardingRequirement> requirements){

    public static RouteOnboardingView from(HotelPayoutAccount account){
        RouteOnboardingStatus status = account.getOnboardingStatus();

        if(status == null && account.getLinkedAccountId() != null){
            status = RouteOnboardingStatus.MANUALLY_LINKED;
        }

        return new RouteOnboardingView(
                account.getHotelId(),
                account.getLinkedAccountId() != null
                ? account.getLinkedAccountId()
                        : account.getOnboardingLinkedAccountId(),
                status,
                account.getProviderActivationStatus(),
                account.getOnboardingLastError(),
                account.getOnboardingStartedAt(),
                account.getOnboardingUpdatedAt(),
                account.getOnboardingRequirements()
        );
    }

    public RouteOnboardingView withMessage(String newMessage){
        return new RouteOnboardingView(
                hotelId,
                linkedAccountId,
                status,
                providerActivationStatus,
                newMessage,
                startedAt,
                updatedAt,
                requirements
        );
    }

    public static RouteOnboardingView notStarted(String hotelId){
        return new RouteOnboardingView(
                hotelId,
                null,
                RouteOnboardingStatus.NOT_STARTED,
                null,
                null,
                null,
                null,
                List.of()
        );
    }
}
    
    