import type { ClubMembersView } from "@/backend/membersRoutes";
import type { MembersPageView, MembersScope } from "@/Domain/members/members";

export type { ClubMembersView };
export type MembersResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(url: string, init?: RequestInit): Promise<MembersResult<T>> {
  try {
    const res = await fetch(url, init);
    const body = (await res.json().catch(() => ({}))) as T & { error?: string };
    return res.ok ? { ok: true, data: body } : { ok: false, error: body.error ?? "generic" };
  } catch {
    return { ok: false, error: "generic" };
  }
}

export const fetchClubMembers = (saveId: string) => call<ClubMembersView>(`/api/saves/${saveId}/club-members`);

export const setClubMembers = (saveId: string, body: { fee?: number; discount?: number }) =>
  call<ClubMembersView>(`/api/saves/${saveId}/club-members`, {
    method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });

export const runMembersCampaign = (saveId: string) =>
  call<{ gain: number; cost: number; view: ClubMembersView }>(`/api/saves/${saveId}/club-members/campaign`, { method: "POST" });

export async function fetchMembersRanking(saveId: string, scope: MembersScope, offset: number, limit: number): Promise<MembersPageView> {
  const res = await fetch(`/api/saves/${saveId}/members?scope=${scope}&offset=${offset}&limit=${limit}`);
  if (!res.ok) throw new Error(`members ${res.status}`);
  return (await res.json()) as MembersPageView;
}
