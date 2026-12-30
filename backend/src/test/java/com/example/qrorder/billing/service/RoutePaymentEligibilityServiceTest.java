package com.example.qrorder.billing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.example.qrorder.billing.config.DevPaymentProperties;
import com.example.qrorder.billing.config.PlatformRazorpayProperties;
import com.example.qrorder.payout.model.HotelPayoutAccount;
import com.example.qrorder.payout.model.RouteOnboardingStatus;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.mock.env.MockEnvironment;

class RoutePaymentEligibilityServiceTest {

    private final MongoTemplate mongo = mock(MongoTemplate.class);
    private final PlatformRazorpayProperties keys = new PlatformRazorpayProperties("rzp_test_x", "secret", "hook");
    private final PlatformRazorpayProperties noKeys = new PlatformRazorpayProperties("", "", "");

    private RoutePaymentEligibilityService service(PlatformRazorpayProperties platform, boolean bypass, String... profiles) {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles(profiles);
        return new RoutePaymentEligibilityService(mongo, platform, new DevPaymentProperties(bypass), env);
    }

    @Test
    void withoutAPayoutAccountOnlinePaymentIsOff() {
        when(mongo.findOne(any(Query.class), eq(HotelPayoutAccount.class))).thenReturn(null);
        assertThat(service(keys, false).isActive("h1")).isFalse();
    }

    @Test
    void anActivatedRoutAccountTurnsItOn() {
        HotelPayoutAccount account = mock(HotelPayoutAccount.class);
        when(account.getOnboardingStatus()).thenReturn(RouteOnboardingStatus.ACTIVATED);
        when(account.getProviderActivationStatus()).thenReturn("activated");
        when(account.getOnboardingLinkedAccountId()).thenReturn("acc_1");
        when(account.getLinkedAccountId()).thenReturn("acc_1");
        when(account.getRouteProductId()).thenReturn("acc_prd_1");
        when(mongo.findOne(any(Query.class), eq(HotelPayoutAccount.class))).thenReturn(account);
        assertThat(service(keys, false).isActive("h1")).isTrue();
    }

    @Test
    void theDevSwitchSkipsThePayoutAccountCheckAndDoesNotTouchTheDatabase() {
        assertThat(service(keys, true, "dev").isActive("h1")).isTrue();
        verifyNoInteractions(mongo);
    }

    @Test
    void theDevSwitchStillNeedsThePlatformRazorpayKeys() {
        assertThat(service(noKeys, true, "dev").isActive("h1")).isFalse();
    }

    @Test
    void theDevSwitchRefusesToStartOutsideTheDevProfile() {
        assertThatThrownBy(() -> service(keys, true, "prod"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("dev");
        assertThatThrownBy(() -> service(keys, true))
                .isInstanceOf(IllegalStateException.class);
    }
}