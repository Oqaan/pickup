package dev.okanaltun.pickup.series;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.okanaltun.pickup.series.dto.*;

@Service
public class SeriesService {

        private static final int MAX_BATCH = 24;

        private final SeriesRepository repository;
        private final ReadingLinkRepository readingLinkRepository;
        private final SeriesAliasRepository seriesAliasRepository;
        private final AdaptationRepository adaptationRepository;

        public SeriesService(SeriesRepository repository,
                        ReadingLinkRepository readingLinkRepository,
                        SeriesAliasRepository seriesAliasRepository,
                        AdaptationRepository adaptationRepository) {
                this.repository = repository;
                this.readingLinkRepository = readingLinkRepository;
                this.seriesAliasRepository = seriesAliasRepository;
                this.adaptationRepository = adaptationRepository;
        }

        @Transactional(readOnly = true)
        public List<SeriesSummaryResponse> findAll() {
                // Every season in one query instead of loading them series by series
                Map<Integer, List<Adaptation>> seasons = adaptationRepository.findAll().stream()
                                .collect(Collectors.groupingBy(a -> a.getSeries().getId()));

                return repository.findAllByOrderByPopularityDesc().stream()
                                .map(s -> {
                                        List<Adaptation> own = seasons.getOrDefault(s.getId(), List.of());
                                        Adaptation newest = own.stream()
                                                        .filter(a -> a.getAddedAt() != null)
                                                        .reduce((a, b) -> later(a, b) ? a : b)
                                                        .orElse(null);
                                        boolean caughtUp = own.stream()
                                                        .max(Comparator.comparingInt(Adaptation::getSortOrder))
                                                        .map(Adaptation::isCaughtUp)
                                                        .orElse(false);
                                        return new SeriesSummaryResponse(s.getSlug(), s.getTitle(), s.getCoverUrl(),
                                                        s.getAliases().stream().map(SeriesAlias::getAlias).toList(),
                                                        s.getId(),
                                                        newSeason(newest),
                                                        s.getTitleNative(),
                                                        s.getPublicationStatus(),
                                                        s.getTotalChapters(),
                                                        s.getTotalVolumes(),
                                                        s.getSourceType(),
                                                        own.size(),
                                                        caughtUp,
                                                        s.getContinuedBy());
                                })
                                .toList();
        }

        private static boolean later(Adaptation a, Adaptation b) {
                int byDate = a.getAddedAt().compareTo(b.getAddedAt());
                return byDate != 0 ? byDate > 0 : a.getSortOrder() > b.getSortOrder();
        }

        private static NewSeasonResponse newSeason(Adaptation a) {
                return a == null ? null : new NewSeasonResponse(a.getName(), a.getAddedAt(), a.getCoverUrl());
        }

        @Transactional(readOnly = true)
        public SeriesDetailResponse findBySlug(String slug) {
                Series series = repository.findBySlug(slug)
                                .orElseThrow(() -> new SeriesNotFoundException(slug));

                // Fetched separately: Hibernate can't join two list collections in one query
                List<ReadingLink> readingLinks = readingLinkRepository
                                .findBySeriesIdOrderBySortOrder(series.getId());
                List<SeriesAlias> aliases = seriesAliasRepository.findBySeriesId(series.getId());

                return detail(series, readingLinks, aliases, resolveRelated(series.getRelated()));
        }

        @Transactional(readOnly = true)
        public List<SeriesDetailResponse> findBySlugs(List<String> slugs) {
                List<String> wanted = slugs.stream().distinct().limit(MAX_BATCH).toList();
                Map<String, Series> found = repository.findWithAdaptationsBySlugIn(wanted).stream()
                                .collect(Collectors.toMap(Series::getSlug, s -> s));
                List<Integer> ids = found.values().stream().map(Series::getId).toList();

                Map<Integer, List<ReadingLink>> readingLinks = readingLinkRepository
                                .findBySeriesIdInOrderBySortOrder(ids).stream()
                                .collect(Collectors.groupingBy(rl -> rl.getSeries().getId()));
                Map<Integer, List<SeriesAlias>> aliases = seriesAliasRepository.findBySeriesIdIn(ids).stream()
                                .collect(Collectors.groupingBy(a -> a.getSeries().getId()));
                Map<String, RelatedSeriesResponse> related = resolveRelated(found.values().stream()
                                .flatMap(s -> s.getRelated().stream())
                                .distinct()
                                .toList()).stream()
                                .collect(Collectors.toMap(RelatedSeriesResponse::slug, r -> r));

                return wanted.stream()
                                .map(found::get)
                                .filter(Objects::nonNull)
                                .map(s -> detail(s,
                                                readingLinks.getOrDefault(s.getId(), List.of()),
                                                aliases.getOrDefault(s.getId(), List.of()),
                                                s.getRelated().stream()
                                                                .map(related::get)
                                                                .filter(Objects::nonNull)
                                                                .toList()))
                                .toList();
        }

        private static SeriesDetailResponse detail(Series series, List<ReadingLink> readingLinks,
                        List<SeriesAlias> aliases, List<RelatedSeriesResponse> related) {
                List<AdaptationResponse> adaptations = series.getAdaptations().stream()
                                .map(a -> new AdaptationResponse(
                                                a.getName(),
                                                a.getEpisodes(),
                                                a.getEpisodeStart(),
                                                a.getEpisodeEnd(),
                                                a.getContinueChapter(),
                                                a.getContinueVolume(),
                                                a.getLastCoveredChapter(),
                                                a.isAnimeOriginal(),
                                                a.isCaughtUp(),
                                                a.getNotes(),
                                                a.getCoverUrl()))
                                .toList();

                return new SeriesDetailResponse(
                                series.getSlug(),
                                series.getTitle(),
                                series.getTitleNative(),
                                series.getCoverUrl(),
                                series.getNotes(),
                                series.getAuthor(),
                                series.getStartYear(),
                                series.getPublicationStatus(),
                                series.getTotalChapters(),
                                series.getTotalVolumes(),
                                series.getSourceType(),
                                series.getVerifiedAt(),
                                aliases.stream().map(SeriesAlias::getAlias).toList(),
                                related,
                                adaptations,
                                readingLinks.stream()
                                                .map(rl -> new ReadingLinkResponse(rl.getLabel(), rl.getUrl()))
                                                .toList());
        }

        private List<RelatedSeriesResponse> resolveRelated(List<String> slugs) {
                if (slugs == null || slugs.isEmpty()) {
                        return List.of();
                }
                Map<String, Series> bySlug = repository.findBySlugIn(slugs).stream()
                                .collect(Collectors.toMap(Series::getSlug, s -> s));
                return slugs.stream()
                                .map(bySlug::get)
                                .filter(Objects::nonNull)
                                .map(s -> new RelatedSeriesResponse(s.getSlug(), s.getTitle(), s.getCoverUrl()))
                                .toList();
        }
}
