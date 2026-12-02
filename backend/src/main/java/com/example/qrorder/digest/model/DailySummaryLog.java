package com.example.qrorder.digest.model;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/** One row per hotel per day. The unique key is what stops a second email. Rows expire after 90 days. */
@Document("dailySummaryLogs")
public class DailySummaryLog {

    @Id
    private String id;

    @Indexed(unique = true)
    private String uniqueKey; // hotelId:yyyy-MM-dd

    private String hotelId;
    private String summaryDate;
    private DailySummaryStatus status;
    private String note;

    @Indexed(expireAfter = "90d")
    private Instant createdAt;

    private Instant updatedAt;

    protected DailySummaryLog() {}

    public DailySummaryLog(String hotelId, String summaryDate, DailySummaryStatus status, Instant now) {
        this.uniqueKey = hotelId + ":" + summaryDate;
        this.hotelId = hotelId;
        this.summaryDate = summaryDate;
        this.status = status;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public String getId() { return id; }
    public String getUniqueKey() { return uniqueKey; }
    public String getHotelId() { return hotelId; }
    public String getSummaryDate() { return summaryDate; }
    public DailySummaryStatus getStatus() { return status; }
    public String getNote() { return note; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}