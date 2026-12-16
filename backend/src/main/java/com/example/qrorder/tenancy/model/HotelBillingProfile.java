package com.example.qrorder.tenancy.model;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("hotelBillingProfiles")
public class HotelBillingProfile {

    @Id
    private String hotelId;

    private String legalName;
    private String gstinEncrypted;
    private String panEncrypted;
    private String billingAddress;
    private String state;
    private String contactName;
    private String contactEmail;
    private String contactPhone;
    private String bankName;
    private String bankAccountHolder;
    private String bankIfsc;
    private String bankAccountLast4;
    private Instant updatedAt;

    protected HotelBillingProfile() {}

    public HotelBillingProfile(String hotelId) {
        this.hotelId = hotelId;
    }

    public String getHotelId() { return hotelId; }
    public String getLegalName() { return legalName; }
    public String getGstinEncrypted() { return gstinEncrypted; }
    public String getPanEncrypted() { return panEncrypted; }
    public String getBillingAddress() { return billingAddress; }
    public String getState() { return state; }
    public String getContactName() { return contactName; }
    public String getContactEmail() { return contactEmail; }
    public String getContactPhone() { return contactPhone; }
    public String getBankName() { return bankName; }
    public String getBankAccountHolder() { return bankAccountHolder; }
    public String getBankIfsc() { return bankIfsc; }
    public String getBankAccountLast4() { return bankAccountLast4; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void setLegalName(String value) { this.legalName = value; }
    public void setGstinEncrypted(String value) { this.gstinEncrypted = value; }
    public void setPanEncrypted(String value) { this.panEncrypted = value; }
    public void setBillingAddress(String value) { this.billingAddress = value; }
    public void setState(String value) { this.state = value; }
    public void setContactName(String value) { this.contactName = value; }
    public void setContactEmail(String value) { this.contactEmail = value; }
    public void setContactPhone(String value) { this.contactPhone = value; }
    public void setBankName(String value) { this.bankName = value; }
    public void setBankAccountHolder(String value) { this.bankAccountHolder = value; }
    public void setBankIfsc(String value) { this.bankIfsc = value; }
    public void setBankAccountLast4(String value) { this.bankAccountLast4 = value; }
    public void setUpdatedAt(Instant value) { this.updatedAt = value; }
}