package com.example.qrorder.billing.repository;

import com.example.qrorder.billing.model.Bill;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface BillRepository extends MongoRepository<Bill, String> {

    Optional<Bill> findByDiningSessionIdAndGuestKey(String diningSessionId, String guestKey);

    List<Bill> findAllByDiningSessionId(String diningSessionId);

    /** The session's table bill. With per-guest bills off this is the session's only bill. */
    default Optional<Bill> findByDiningSessionId(String diningSessionId) {
        return findByDiningSessionIdAndGuestKey(diningSessionId, Bill.TABLE);
    }
}