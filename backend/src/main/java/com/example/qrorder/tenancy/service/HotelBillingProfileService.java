package com.example.qrorder.tenancy.service;

import com.example.qrorder.billing.provider.SecretBox;
import com.example.qrorder.common.error.DomainException;
import com.example.qrorder.tenancy.context.TenantContext;
import com.example.qrorder.tenancy.dto.BillingHeader;
import com.example.qrorder.tenancy.dto.HotelBillingProfileResponse;
import com.example.qrorder.tenancy.dto.UpdateHotelBillingProfileRequest;
import com.example.qrorder.tenancy.model.HotelBillingProfile;
import com.example.qrorder.tenancy.model.HotelRole;
import com.example.qrorder.tenancy.repository.HotelBillingProfileRepository;
import java.time.Clock;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
public class HotelBillingProfileService {

    private final HotelBillingProfileRepository profiles;
    private final SecretBox secrets;
    private final Clock clock;

    public HotelBillingProfileService(
            HotelBillingProfileRepository profiles,
            SecretBox secrets,
            Clock clock) {
        this.profiles = profiles;
        this.secrets = secrets;
        this.clock = clock;
    }

    public HotelBillingProfileResponse get(TenantContext tenant) {
        requireOwner(tenant);
        requireEncryptionKey();

        return profiles.findById(tenant.hotelId())
                .map(profile -> HotelBillingProfileResponse.from(profile, secrets))
                .orElseGet(() -> HotelBillingProfileResponse.empty(tenant.hotelId()));
    }

    public HotelBillingProfileResponse update(
            TenantContext tenant,
            UpdateHotelBillingProfileRequest request) {
        requireOwner(tenant);
        requireEncryptionKey();

        HotelBillingProfile profile = profiles.findById(tenant.hotelId())
                .orElseGet(() -> new HotelBillingProfile(tenant.hotelId()));

        if (request.legalName() != null) {
            profile.setLegalName(clean(request.legalName()));
        }
        if (request.gstin() != null) {
            profile.setGstinEncrypted(encryptIdentifier(request.gstin()));
        }
        if (request.pan() != null) {
            profile.setPanEncrypted(encryptIdentifier(request.pan()));
        }
        if (request.billingAddress() != null) {
            profile.setBillingAddress(clean(request.billingAddress()));
        }
        if (request.state() != null) {
            profile.setState(clean(request.state()));
        }
        if (request.contactName() != null) {
            profile.setContactName(clean(request.contactName()));
        }
        if (request.contactEmail() != null) {
            profile.setContactEmail(clean(request.contactEmail()));
        }
        if (request.contactPhone() != null) {
            profile.setContactPhone(clean(request.contactPhone()));
        }
        if (request.bankName() != null) {
            profile.setBankName(clean(request.bankName()));
        }
        if (request.bankAccountHolder() != null) {
            profile.setBankAccountHolder(clean(request.bankAccountHolder()));
        }
        if (request.bankIfsc() != null) {
            profile.setBankIfsc(cleanUpper(request.bankIfsc()));
        }
        if (request.bankAccountLast4() != null) {
            profile.setBankAccountLast4(clean(request.bankAccountLast4()));
        }

        profile.setUpdatedAt(clock.instant());
        return HotelBillingProfileResponse.from(profiles.save(profile), secrets);
    }

    public BillingHeader header(String hotelId){
        return profiles.findById(hotelId)
                .map(p -> new BillingHeader(p.getLegalName(), readGstin(p.getGstinEncrypted()),
                        p.getBillingAddress(), p.getState(), p.getContactPhone()))
                .orElseGet(BillingHeader::empty);
    }

    private String readGstin(String stored){
        if(stored == null || stored.isBlank() || !secrets.configured()){
            return null;
        }
        try{
            return secrets.decrypt(stored);
        }catch (RuntimeException unreadable){
            return null;
        }
    }

    private static void requireOwner(TenantContext tenant) {
        tenant.requireAnyRole(HotelRole.OWNER);
    }

    private void requireEncryptionKey() {
        if (!secrets.configured()) {
            throw DomainException.conflict(
                    "Configure APP_PAYMENTS_ENCRYPTION_KEY before using the billing profile");
        }
    }

    private String encryptIdentifier(String value) {
        String normalized = cleanUpper(value);
        return normalized == null ? null : secrets.encrypt(normalized);
    }

    private static String cleanUpper(String value) {
        String cleaned = clean(value);
        return cleaned == null ? null : cleaned.toUpperCase(Locale.ROOT);
    }

    private static String clean(String value) {
        if (value == null) {
            return null;
        }
        String cleaned = value.strip();
        return cleaned.isEmpty() ? null : cleaned;
    }
}