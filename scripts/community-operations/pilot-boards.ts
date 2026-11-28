export const pilotBoards = [
  { key: "notice", name: "공지", writeMode: "staff" },
  { key: "questions", name: "기술 질문", writeMode: "members" },
  { key: "general", name: "자유 게시판", writeMode: "members" },
] as const;

export function pilotBuildBoardIds(
  documents: readonly { collection: string; data: Record<string, unknown>; documentId: string }[],
) {
  return new Map(
    pilotBoards.map(({ key }) => {
      const matches = documents.filter(
        (doc) => doc.collection === "forum-boards" && doc.data.key === key,
      );
      if (matches.length !== 1)
        throw new Error(`Build seed must declare exactly one forum-boards document for "${key}".`);
      return [key, matches[0].documentId] as const;
    }),
  );
}

export function adoptPilotBoards(
  siteId: string,
  documents: readonly Record<string, unknown>[],
  buildIds?: ReadonlyMap<string, string>,
) {
  const boards: { key: string; id: string }[] = [];
  const problems: string[] = [];
  for (const { key, writeMode } of pilotBoards) {
    const board = documents.find((doc) => doc.key === key);
    if (!board) {
      problems.push(`${key}: missing on site "${siteId}"`);
      continue;
    }
    const expected = {
      siteId,
      slug: key,
      status: "published",
      visibility: "public",
      audience: "public",
      writeMode,
      ...(buildIds && { id: buildIds.get(key) }),
      ...(key === "questions" && { commentsEnabled: true, moderation: "published" }),
    };
    for (const [field, value] of Object.entries(expected)) {
      if (board[field] !== value)
        problems.push(`${key}.${field}: expected ${String(value)}, found ${String(board[field])}`);
    }
    if (typeof board.id !== "string") problems.push(`${key}: missing document ID`);
    else boards.push({ key, id: board.id });
  }
  if (problems.length) throw new Error(`Cannot adopt pilot boards:\n${problems.join("\n")}`);
  return boards;
}
