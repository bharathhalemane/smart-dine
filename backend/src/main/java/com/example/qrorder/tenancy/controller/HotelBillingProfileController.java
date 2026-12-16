package com.example.qrorder.tenancy.controller;

import com.example.qrorder.tenancy.context.CurrentTenant;
import com.example.qrorder.tenancy.context.TenantContext;
import com.example.qrorder.tenancy.dto.HotelBillingProfileResponse;
import com.example.qrorder.tenancy.dto.UpdateHotelBillingProfileRequest;
import com.example.qrorder.tenancy.service.HotelBillingProfileService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/hotels/{hotelId}/billing-profile")
public class HotelBillingProfileController {

    private final HotelBillingProfileService service;

    public HotelBillingProfileController(HotelBillingProfileService service) {
        this.service = service;
    }

    @GetMapping
    public HotelBillingProfileResponse get(@CurrentTenant TenantContext tenant) {
        return service.get(tenant);
    }

    @PatchMapping
    public HotelBillingProfileResponse update(
            @CurrentTenant TenantContext tenant,
            @Valid @RequestBody UpdateHotelBillingProfileRequest request) {
        return service.update(tenant, request);
    }
}