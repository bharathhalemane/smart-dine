package com.example.qrorder.payout.service;

import com.example.qrorder.payout.model.PayoutScheduleLock;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class PayoutScheduleMutex {

    private static final Duration LOCK_LEASE = Duration.ofMinutes(2);
    private static final int MAX_ATTEMPTS = 250;

    private final MongoTemplate mongo;
    private final Clock clock;
    private final TransactionTemplate requiresNew;

    public PayoutScheduleMutex(
            MongoTemplate mongo,
            Clock clock,
            PlatformTransactionManager transactionManager) {
        this.mongo = mongo;
        this.clock = clock;
        this.requiresNew = new TransactionTemplate(transactionManager);
        this.requiresNew.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public PayoutScheduleLock acquire(String hotelId) {
        for (int attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            String token = UUID.randomUUID().toString();
            Instant now = clock.instant();

            try {
                PayoutScheduleLock lock = requiresNew.execute(status -> {
                    Criteria unlocked = new Criteria().orOperator(
                            Criteria.where("lockedUntil").exists(false),
                            Criteria.where("lockedUntil").lt(now));

                    Query query = Query.query(
                            Criteria.where("id").is(hotelId).andOperator(unlocked));

                    Update update = new Update()
                            .setOnInsert("id", hotelId)
                            .set("token", token)
                            .set("lockedUntil", now.plus(LOCK_LEASE));

                    return mongo.findAndModify(
                            query,
                            update,
                            FindAndModifyOptions.options().upsert(true).returnNew(true),
                            PayoutScheduleLock.class);
                });

                if (lock != null && token.equals(lock.getToken())) {
                    return lock;
                }
            } catch (DuplicateKeyException anotherScheduleIsRunning) {
                // Retry after the current restaurant payout calculation releases its lock.
            }

            try {
                Thread.sleep(20);
            } catch (InterruptedException interrupted) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("Interrupted while waiting to schedule a payout", interrupted);
            }
        }

        throw new IllegalStateException("Payout scheduling is busy for this restaurant; retry the event");
    }

    public void releaseWhenDone(PayoutScheduleLock lock) {
        if (TransactionSynchronizationManager.isActualTransactionActive()
                && TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    release(lock);
                }
            });
        } else {
            release(lock);
        }
    }

    private void release(PayoutScheduleLock lock) {
        requiresNew.executeWithoutResult(status -> {
            mongo.updateFirst(
                    Query.query(Criteria.where("id").is(lock.getId())
                            .and("token").is(lock.getToken())),
                    new Update().unset("token").unset("lockedUntil"),
                    PayoutScheduleLock.class);
        });
    }
}