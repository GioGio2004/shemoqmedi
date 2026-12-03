import { describe, expect, it } from "vitest";
import { byPanel, type DirectoryMember } from "@/components/jury/JuryDirectory";
import { panelName } from "@/components/jury/jurorInfo";
import type { JurorPanel } from "@/convex-helpers-api";

function member(slug: string, category: string | null, panel: JurorPanel | null): DirectoryMember {
  return {
    slug,
    name: slug,
    title: "Role",
    category,
    panel,
    location: null,
    website: null,
    linkedinUrl: null,
    bio: null,
    isFounding: false,
    imageUrl: null,
    evaluations: 0,
  };
}

const games: JurorPanel = { name: "Game Design", nameKa: null, order: 9 };
const design: JurorPanel = { name: "Design & UI", nameKa: "დიზაინი და UI", order: 0 };

describe("jury panels on the site", () => {
  it("groups members in the panel order an admin set, no-panel members last", () => {
    const jurors = [member("a", "game-design", games), member("b", null, null), member("c", "design", design), member("d", "game-design", games)];
    const bands = byPanel(jurors, "Jury", "en");
    expect(bands.map((b) => b.name)).toEqual(["Design & UI", "Game Design", "Jury"]);
    expect(bands[1].members.map((m) => m.slug)).toEqual(["a", "d"]);
  });

  it("uses the Georgian name on /ka/jury, else the English one", () => {
    const bands = byPanel([member("a", "game-design", games), member("c", "design", design)], "ჟიური", "ka");
    expect(bands.map((b) => b.name)).toEqual(["დიზაინი და UI", "Game Design"]);
  });

  it("names a juror's panel, or just Jury", () => {
    expect(panelName(games)).toBe("Game Design");
    expect(panelName(null)).toBe("Jury");
    expect(panelName(undefined)).toBe("Jury");
  });
});
