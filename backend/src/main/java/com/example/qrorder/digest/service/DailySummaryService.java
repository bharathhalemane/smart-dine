package com.example.qrorder.digest.service;

import com.example.qrorder.common.mail.EmailSender;
import com.example.qrorder.digest.config.DailySummaryProperties;
import com.example.qrorder.digest.model.DailySummaryLog;
import com.example.qrorder.digest.model.DailySummaryStatus;
import com.example.qrorder.earnings.dto.EarningsSummary;
import com.example.qrorder.earnings.service.EarningsReportService;
import com.example.qrorder.identity.model.User;
import com.example.qrorder.identity.model.UserStatus;
import com.example.qrorder.payout.model.PayoutTransfer;
import com.example.qrorder.payout.model.TransferStatus;
import com.example.qrorder.tenancy.model.Hotel;
import com.example.qrorder.tenancy.model.HotelStatus;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

/** Sends each active hotel's owner yesterday's online payment summary, once, from the configured local hour. */
@Service
public class DailySummaryService {

    private static final Duration STALE_CLAIM = Duration.ofMinutes(30);
    private static final Logger log = LoggerFactory.getLogger(DailySummaryService.class);

    private final MongoTemplate mongo;
    private final EarningsReportService reports;
    private final DailySummaryComposer composer;
    private final EmailSender emailSender;
    private final DailySummaryProperties props;

    public DailySummaryService(MongoTemplate mongo, EarningsReportService reports, DailySummaryComposer composer,
                               EmailSender emailSender, DailySummaryProperties props) {
        this.mongo = mongo;
        this.reports = reports;
        this.composer = composer;
        this.emailSender = emailSender;
        this.props = props;
    }

    /** Looks at every active hotel as of now. Returns how many emails were sent. One hotel's problem never stops the rest. */
    public int runAt(Instant now) {
        int sent = 0;
        for (Hotel hotel : mongo.find(Query.query(Criteria.where("status").is(HotelStatus.ACTIVE)), Hotel.class)) {
            try {
                if (sendIfDue(hotel, now)) {
                    sent++;
                }
            } catch (RuntimeException e) {
                log.warn("Daily summary for hotel {} failed, will try again: {}", hotel.getId(), e.getMessage());
            }
        }
        return sent;
    }

    private boolean sendIfDue(Hotel hotel, Instant now) {
        ZonedDateTime local = now.atZone(ZoneId.of(hotel.getTimezone()));
        if (local.getHour() < props.hour()) {
            return false; // not yet today
        }
        LocalDate day = local.toLocalDate().minusDays(1);
        if (!claim(hotel.getId(), day, now)) {
            return false; // already sent, skipped, or another server has it
        }

        boolean mailed = false;
        try {
            User owner = hotel.getOwnerUserId() == null ? null : mongo.findById(hotel.getOwnerUserId(), User.class);
            if (owner == null || owner.getStatus() != UserStatus.ACTIVE) {
                finish(hotel.getId(), day, DailySummaryStatus.SKIPPED, "No active owner to send to", now);
                return false;
            }
            EarningsSummary summary = reports.summaryFor(hotel.getId(), day, day);
            if (!composer.hasActivity(summary)) {
                finish(hotel.getId(), day, DailySummaryStatus.SKIPPED, "No online activity", now);
                return false;
            }
            long waiting = mongo.count(Query.query(Criteria.where("hotelId").is(hotel.getId()).and("status")
                    .in(TransferStatus.PENDING, TransferStatus.FAILED, TransferStatus.NEEDS_REVIEW)), PayoutTransfer.class);
            DailySummaryComposer.Email email = composer.compose(owner.getName(), hotel.getName(), summary, waiting);

            emailSender.send(owner.getEmail(), email.subject(), email.body());
            mailed = true;
            finish(hotel.getId(), day, DailySummaryStatus.SENT, null, now);
            return true;
        } catch (RuntimeException e) {
            if (!mailed) {
                release(hotel.getId(), day); // nothing went out: the next run tries again
            }
            throw e;
        }
    }

    /** True if this caller now owns the day for this hotel. */
    private boolean claim(String hotelId, LocalDate day, Instant now) {
        try {
            mongo.insert(new DailySummaryLog(hotelId, day.toString(), DailySummaryStatus.SENDING, now));
            return true;
        } catch (DuplicateKeyException exists) {
            // a claim left by a server that stopped mid-way is taken over after 30 minutes
            long removed = mongo.remove(Query.query(Criteria.where("uniqueKey").is(hotelId + ":" + day)
                            .and("status").is(DailySummaryStatus.SENDING).and("updatedAt").lt(now.minus(STALE_CLAIM))),
                    DailySummaryLog.class).getDeletedCount();
            if (removed == 0) {
                return false;
            }
            try {
                mongo.insert(new DailySummaryLog(hotelId, day.toString(), DailySummaryStatus.SENDING, now));
                return true;
            } catch (DuplicateKeyException lostTheRace) {
                return false;
            }
        }
    }

    private void finish(String hotelId, LocalDate day, DailySummaryStatus status, String note, Instant now) {
        Update update = new Update().set("status", status).set("updatedAt", now);
        if (note != null) {
            update.set("note", note);
        }
        mongo.updateFirst(Query.query(Criteria.where("uniqueKey").is(hotelId + ":" + day)), update, DailySummaryLog.class);
    }

    private void release(String hotelId, LocalDate day) {
        mongo.remove(Query.query(Criteria.where("uniqueKey").is(hotelId + ":" + day)
                .and("status").is(DailySummaryStatus.SENDING)), DailySummaryLog.class);
    }
}