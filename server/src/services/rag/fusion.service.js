export const reciprocalRankFusion = (
  semanticResults,
  keywordResults,
  { k = 60, semanticWeight = 0.6, keywordWeight = 0.4, topK } = {}
) => {
  const fused = new Map();

  for (const [source, results, weight] of [
    ['semantic', semanticResults, semanticWeight],
    ['keyword', keywordResults, keywordWeight],
  ]) {
    results.forEach((result, index) => {
      const rankField = `${source}Rank`;
      const previous = fused.get(result.id);
      if (previous?.[rankField] != null) return;

      const rank = index + 1;
      const rrfScore = (previous?.rrfScore ?? 0) + weight / (k + rank);
      fused.set(result.id, {
        ...previous,
        ...result,
        metadata: { ...previous?.metadata, ...result.metadata },
        score: rrfScore,
        rrfScore,
        semanticScore: previous?.semanticScore ?? null,
        keywordScore: previous?.keywordScore ?? null,
        semanticRank: previous?.semanticRank ?? null,
        keywordRank: previous?.keywordRank ?? null,
        [`${source}Score`]: result.score,
        [rankField]: rank,
        retrievalSources: [...(previous?.retrievalSources ?? []), source],
      });
    });
  }

  return [...fused.values()].sort((a, b) => b.rrfScore - a.rrfScore).slice(0, topK);
};
