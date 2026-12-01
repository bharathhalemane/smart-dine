package com.example.qrorder.digest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.example.qrorder.digest.model.DailySummaryLog;
import com.example.qrorder.digest.model.DailySummaryStatus;
import com.example.qrorder.digest.service.DailySummaryService;
import com.example.qrorder.earnings.model.EarningsEntry;
import com.example.qrorder.earnings.service.EarningsLedger;
import com.example.qrorder.identity.model.User;
import com.example.qrorder.identity.model.UserStatus;
import com.example.qrorder.payout.model.PayoutTransfer;
import com.example.qrorder.support.AbstractIntegrationTest;
import com.example.qrorder.tenancy.model.Hotel;
import com.example.qrorder.tenancy.model.HotelStatus;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

class DailySummaryServiceIT extends AbstractIntegrationTest {

    // 04:00 UTC is 09:30 in India: the summary for 11 Nov is due. 03:00 UTC is 08:30: not yet.
    private static final Instant DUE = Instant.parse("2026-11-12T04:00:00Z");
    private static final Instant TOO_EARLY = Instant.parse("2026-11-12T03:00:00Z");
    private static final Instant SOME_TIME_ON_11_NOV = Instant.parse("2026-11-11T05:00:00Z");

    @Autowired MongoTemplate mongo;
    @Autowired DailySummaryService service;
    @Autowired EarningsLedger ledger;

    String hotelId;
    String ownerId;

    @BeforeEach
    void seed() {
        for (Class<?> type : List.of(Hotel.class, User.class, EarningsEntry.class, PayoutTransfer.class,
                DailySummaryLog.class)) {
            mongo.remove(new Query(), type);
        }
        ownerId = mongo.insert(new User("owner@example.com", "hash", "Owner Olivia")).getId();
        hotelId = mongo.insert(new Hotel("digest-hotel", "Digest Hotel", ownerId, null, "Asia/Kolkata", "INR",
                Instant.now())).getId();
        ledger.recordOnlineCapture(hotelId, "p1", "b", "s", "pay_1", 10_000, 236L, SOME_TIME_ON_11_NOV);
    }

    private long logs() {
        return mongo.count(new Query(), DailySummaryLog.class);
    }

    @Test
    void theOwnerGetsYesterdaysSummaryOnce() {
        assertThat(service.runAt(DUE)).isEqualTo(1);
        assertThat(service.runAt(DUE.plusSeconds(900))).isZero(); // the next timer tick, same morning

        ArgumentCaptor<String> subject = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(emailSender, times(1)).send(eq("owner@example.com"), subject.capture(), body.capture());
        assertThat(subject.getValue()).isEqualTo("Digest Hotel - online payments for 11 Nov 2026");
        assertThat(body.getValue()).contains("Hi Owner Olivia,").contains("Online payments received: 1")
                .contains("INR 100.00").contains("INR 97.64");
        assertThat(mongo.findOne(new Query(), DailySummaryLog.class).getStatus()).isEqualTo(DailySummaryStatus.SENT);
    }

    @Test
    void nothingIsSentBeforeTheLocalHour() {
        assertThat(service.runAt(TOO_EARLY)).isZero();

        verify(emailSender, never()).send(anyString(), anyString(), anyString());
        assertThat(logs()).isZero();
    }

    @Test
    void aDayWithNoActivityIsSkippedAndNotLookedAtAgain() {
        ledger.recordOnlineCapture(hotelId, "p1", "b", "s", "pay_1", 10_000, 236L, SOME_TIME_ON_11_NOV); // same entry, no change
        mongo.remove(new Query(), EarningsEntry.class); // now nothing happened on 11 Nov

        assertThat(service.runAt(DUE)).isZero();
        assertThat(service.runAt(DUE.plusSeconds(900))).isZero();

        verify(emailSender, never()).send(anyString(), anyString(), anyString());
        assertThat(mongo.findOne(new Query(), DailySummaryLog.class).getStatus()).isEqualTo(DailySummaryStatus.SKIPPED);
    }

    @Test
    void ifMailFailsNothingIsRecordedAndTheNextRunTriesAgain() {
        doThrow(new RuntimeException("smtp down")).doNothing().when(emailSender).send(anyString(), anyString(), anyString());

        assertThat(service.runAt(DUE)).isZero();
        assertThat(logs()).isZero();

        assertThat(service.runAt(DUE.plusSeconds(900))).isEqualTo(1);
        verify(emailSender, times(2)).send(eq("owner@example.com"), anyString(), anyString());
        assertThat(logs()).isEqualTo(1);
    }

    @Test
    void suspendedHotelsAndDisabledOwnersGetNothing() {
        mongo.updateFirst(Query.query(Criteria.where("id").is(hotelId)),
                new Update().set("status", HotelStatus.SUSPENDED), Hotel.class);
        assertThat(service.runAt(DUE)).isZero();

        mongo.updateFirst(Query.query(Criteria.where("id").is(hotelId)),
                new Update().set("status", HotelStatus.ACTIVE), Hotel.class);
        mongo.updateFirst(Query.query(Criteria.where("id").is(ownerId)),
                new Update().set("status", UserStatus.DISABLED), User.class);
        assertThat(service.runAt(DUE)).isZero();

        verify(emailSender, never()).send(anyString(), anyString(), anyString());
    }

    @Test
    void twoServersRunningAtOnceSendOneEmail() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(4);
        CountDownLatch gate = new CountDownLatch(1);
        List<Future<Integer>> runs = new java.util.ArrayList<>();
        for (int i = 0; i < 4; i++) {
            runs.add(pool.submit(() -> {
                gate.await();
                return service.runAt(DUE);
            }));
        }
        gate.countDown();
        int sent = 0;
        for (Future<Integer> run : runs) {
            sent += run.get();
        }
        pool.shutdown();

        assertThat(sent).isEqualTo(1);
        verify(emailSender, times(1)).send(eq("owner@example.com"), anyString(), anyString());
    }

    @Test
    void aClaimLeftByADeadServerIsTakenOverAfterThirtyMinutes() {
        mongo.insert(new DailySummaryLog(hotelId, "2026-11-11", DailySummaryStatus.SENDING, DUE.minusSeconds(3_600)));

        assertThat(service.runAt(DUE)).isEqualTo(1);

        verify(emailSender, times(1)).send(eq("owner@example.com"), anyString(), anyString());
    }

    @Test
    void aFreshClaimBySomeoneElseIsLeftAlone() {
        mongo.insert(new DailySummaryLog(hotelId, "2026-11-11", DailySummaryStatus.SENDING, DUE.minusSeconds(60)));

        assertThat(service.runAt(DUE)).isZero();

        verify(emailSender, never()).send(anyString(), anyString(), anyString());
    }

    @Test
    void waitingPayoutsAreMentioned() {
        mongo.insert(new PayoutTransfer(hotelId, "p1", "pay_1", 9_764, "INR",
                com.example.qrorder.payout.model.TransferStatus.PENDING, "waiting", Instant.now()));

        service.runAt(DUE);

        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(emailSender).send(eq("owner@example.com"), anyString(), body.capture());
        assertThat(body.getValue()).contains("1 payout to your account is not sent yet");
    }
}