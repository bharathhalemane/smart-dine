package com.example.qrorder.digest.service;

import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Every 15 minutes. Safe on several servers: the per-day claim decides who sends. */
@Component
@EnableScheduling
@ConditionalOnProperty(name = "app.daily-summary.sweep-enabled", havingValue = "true")
public class DailySummarySweeper {

    private static final Logger log = LoggerFactory.getLogger(DailySummarySweeper.class);

    private final DailySummaryService service;
    private final Clock clock;

    public DailySummarySweeper(DailySummaryService service, Clock clock) {
        this.service = service;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${app.daily-summary.sweep-ms:900000}",
            initialDelayString = "${app.daily-summary.sweep-ms:900000}")
    public void run() {
        try {
            int sent = service.runAt(clock.instant());
            if (sent > 0) {
                log.info("Sent {} daily summaries", sent);
            }
        } catch (RuntimeException e) {
            log.warn("Daily summary run failed", e);
        }
    }
}