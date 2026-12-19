package com.example.qrorder.payout.dto;

import com.example.qrorder.payout.model.HotelPayoutAccount;
import com.example.qrorder.payout.model.RouteOnboardingStatus;

import java.time.Instant;

public record RouteOnboardingView (
    String hotelId,
    String linkedAccountId,
    RouteOnboardingStatus status,
    String providerActivationStatus,
    String message,
    Instant startedAt,
    Instant updatedAt){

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
                account.getOnboardingUpdatedAt()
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
                updatedAt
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
                null
        );
    }
}
    
    