export const journalState: { posts: unknown[] } = { posts: [] };
export async function getPosts() { return journalState.posts; }
