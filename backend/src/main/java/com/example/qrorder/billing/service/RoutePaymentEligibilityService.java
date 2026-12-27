package com.example.qrorder.billing.service;

import com.example.qrorder.billing.config.PlatformRazorpayProperties;
import com.example.qrorder.payout.model.HotelPayoutAccount;
import com.example.qrorder.payout.model.RouteOnboardingStatus;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;


@Service
public class RoutePaymentEligibilityService {

    private final MongoTemplate mongo;
    private final PlatformRazorpayProperties platform;

    public RoutePaymentEligibilityService(
            MongoTemplate mongo,
            PlatformRazorpayProperties platform){
        this.mongo = mongo;
        this.platform = platform;
    }

    public boolean isActive(String hotelId) {
        if (!platform.enabled()) {
            return false;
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
    
    