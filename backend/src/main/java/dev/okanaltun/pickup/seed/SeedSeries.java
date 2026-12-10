package dev.okanaltun.pickup.seed;

import java.util.List;

public record SeedSeries(
                String slug,
                String title,
                String titleNative,
                String coverUrl,
                String notes,
                String author,
                Integer startYear,
                String publicationStatus,
                Integer totalChapters,
                Integer totalVolumes,
                String sourceType,
                String verifiedAt,
                Integer anilistId,
                Integer popularity,
                String mangadexId,
                List<String> aliases,
                List<String> related,
                String continuedBy,
                List<SeedAdaptation> adaptations,
                List<SeedReadingLink> readingLinks) {

        public record SeedAdaptation(
                        String name,
                        Integer episodes,
                        Integer episodeStart,
                        Integer episodeEnd,
                        Integer sortOrder,
                        Integer continueChapter,
                        Integer continueVolume,
                        Integer lastCoveredChapter,
                        Boolean animeOriginal,
                        Boolean caughtUp,
                        String coverUrl,
                        String notes,
                        String addedAt) {
        }

        public record SeedReadingLink(
                        String label,
                        String url,
                        Integer sortOrder) {
        }
}