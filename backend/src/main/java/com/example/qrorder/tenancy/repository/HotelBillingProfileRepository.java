package com.example.qrorder.tenancy.repository;

import com.example.qrorder.tenancy.model.HotelBillingProfile;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HotelBillingProfileRepository
        extends MongoRepository<HotelBillingProfile, String> {
}