import { describe, expect, test } from "bun:test";
import {
  CONTINENT_ORDER, competitionName, continentI18nKey, countryDisplayName, nationalityDisplayName, groupCountriesByContinent, leagueLabel,
  leaguesOfCountry, matchesCountryQuery,
} from "@/Domain/world/labels";
import type { CountryEntry } from "@/types/worldTypes";
import { STATE_NAMES } from "@/Domain/estaduais/names";
import type { LeagueData } from "@/types/playerTypes";

const C = (name: string, iso2: string, continent: CountryEntry["continent"], slug = name.toLowerCase()): CountryEntry =>
  ({ slug, name, flag: iso2.toLowerCase(), iso2, playable: true, headline: "", continent });
const L = (slug: string, name: string, country: string): LeagueData =>
  ({ slug, name, country, season: "2024-25", standings: [] });

describe("countryDisplayName", () => {
  test("usa a tradução i18n quando existe", () => {
    const t = (key: string, o: { defaultValue: string }) => (key === "newGame.countries.england.name" ? "Inglaterra" : o.defaultValue);
    expect(countryDisplayName(C("England", "GB", "Europe", "england"), "pt-BR", t)).toBe("Inglaterra");
  });
  test("cai para Intl.DisplayNames pelo iso2", () => {
    const t = (_k: string, o: { defaultValue: string }) => o.defaultValue;
    expect(countryDisplayName(C("Germany", "DE", "Europe"), "pt-BR", t)).toBe("Alemanha");
    expect(countryDisplayName(C("Germany", "DE", "Europe"), "en", t)).toBe("Germany");
  });
  test("England continua England em en (iso GB seria United Kingdom)", () => {
    const t = (_k: string, o: { defaultValue: string }) => o.defaultValue;
    expect(countryDisplayName(C("England", "GB", "Europe", "england"), "en", t)).toBe("England");
  });
});

describe("competitionName: leagues with the same name", () => {
  const catalog = [
    { slug: "premier_league", name: "Premier League", country: "England", iso2: "GB" },
    { slug: "of_armenian_premier_league", name: "Premier League", country: "Armenia", iso2: "AM" },
    { slug: "of_liga_mx", name: "Liga MX", country: "Mexico", iso2: "MX" },
  ] as unknown as LeagueData[];

  test("the native league keeps the name, the other gets its country", () => {
    expect(competitionName("premier_league", catalog, "pt-BR")).toBe("Premier League");
    expect(competitionName("of_armenian_premier_league", catalog, "en")).toBe("Premier League (Armenia)");
    expect(competitionName("of_armenian_premier_league", catalog, "pt-BR")).toBe("Premier League (Armênia)");
  });

  test("a name no other league uses stays as it is", () => {
    expect(competitionName("of_liga_mx", catalog, "pt-BR")).toBe("Liga MX");
  });
});

describe("leagueLabel / competitionName", () => {
  const leagues = [L("premier_league", "Premier League", "England"), L("of_armenian_premier_league", "Premier League", "Armenia")];
  test("rótulo inclui o país para desambiguar", () => {
    expect(leagueLabel(leagues[1]!, "Armênia")).toBe("Premier League · Armênia");
  });
  test("competitionName resolve pelo slug e cai para título legível", () => {
    expect(competitionName("premier_league", leagues)).toBe("Premier League");
    expect(competitionName("of_unknown_cup", leagues)).toBe("Unknown Cup");
    expect(competitionName("brazil_serie_a", leagues)).toBe("Brazil Serie A");
  });
});

describe("groupCountriesByContinent", () => {
  test("agrupa na ordem fixa de continentes e ordena por nome exibido", () => {
    const countries = [C("Uruguay", "UY", "South America"), C("Albania", "AL", "Europe"), C("Brazil", "BR", "South America"), C("Fiji", "FJ", undefined)];
    const groups = groupCountriesByContinent(countries, (c) => c.name);
    expect(groups.map((g) => g.continent)).toEqual(["Europe", "South America", "Other"]);
    expect(groups[1]!.countries.map((c) => c.name)).toEqual(["Brazil", "Uruguay"]);
    expect(CONTINENT_ORDER[0]).toBe("Europe");
  });
});

describe("leaguesOfCountry", () => {
  test("mantém a ordem do leagueData (nível), filtrando pelo país", () => {
    const ls = [L("a", "A", "Italy"), L("b", "B", "Spain"), L("c", "C", "Italy")];
    expect(leaguesOfCountry(ls, "Italy").map((l) => l.slug)).toEqual(["a", "c"]);
  });
});

describe("continentI18nKey", () => {
  test("minúsculo com underscore no lugar do espaço", () => {
    expect(continentI18nKey("South America")).toBe("south_america");
    expect(continentI18nKey("Europe")).toBe("europe");
    expect(continentI18nKey("Other")).toBe("other");
  });
});

describe("competitionName — cups", () => {
  const cupLeagues = [
    { slug: "premier_league", name: "Premier League", country: "England", iso2: "GB" },
    { slug: "brazil_serie_a", name: "Brasileirão", country: "Brazil", iso2: "BR" },
    { slug: "of_j_league", name: "J1 League", country: "Japan", iso2: "JP" },
  ] as unknown as Parameters<typeof competitionName>[1];

  test("named cups", () => {
    expect(competitionName("cup_england", cupLeagues)).toBe("FA Cup");
    expect(competitionName("cup_brazil", cupLeagues, "pt-BR")).toBe("Copa do Brasil");
  });
  test("generic cup by country, localised", () => {
    expect(competitionName("cup_japan", cupLeagues, "en")).toBe("Japan Cup");
    expect(competitionName("cup_japan", cupLeagues, "pt-BR")).toBe("Copa nacional (Japão)");
  });
  test("unknown cup slug falls back to title case", () => {
    expect(competitionName("cup_atlantis", cupLeagues)).toBe("Cup Atlantis");
  });
  test("leagues unchanged", () => {
    expect(competitionName("premier_league", cupLeagues)).toBe("Premier League");
  });
});

describe("competitionName — continentais", () => {
  test("continental competitions have fixed names", () => {
    expect(competitionName("ucl", [], "en")).toBe("Champions League");
    expect(competitionName("uel", [], "pt-BR")).toBe("Europa League");
    expect(competitionName("lib", [], "pt-BR")).toBe("Copa Libertadores");
    expect(competitionName("sud", [], "en")).toBe("Copa Sudamericana");
    expect(competitionName("sud", [], "pt-BR")).toBe("Copa Sul-Americana");
  });
});

describe("matchesCountryQuery", () => {
  test("query vazia sempre bate", () => {
    expect(matchesCountryQuery("", ["Qualquer coisa"])).toBe(true);
    expect(matchesCountryQuery("   ", ["Qualquer coisa"])).toBe(true);
  });
  test("bate sem diferenciar maiúsculas e ignorando acento", () => {
    expect(matchesCountryQuery("alem", ["Alemanha"])).toBe(true);
    expect(matchesCountryQuery("europa", ["Brasil", "América do Sul", "Europa"])).toBe(true);
    expect(matchesCountryQuery("sao", ["São Paulo"])).toBe(true);
    expect(matchesCountryQuery("ARG", ["Argentina"])).toBe(true);
  });
  test("não bate quando nenhuma parte contém a query", () => {
    expect(matchesCountryQuery("xyz", ["Brasil", "América do Sul"])).toBe(false);
  });
});

describe("nationalityDisplayName", () => {
  const t = (key: string, opts: { defaultValue: string }) => (key === "newGame.countries.england.name" ? "Inglaterra" : opts.defaultValue);
  test("i18n key, then Intl by ISO, then the raw name", () => {
    expect(nationalityDisplayName("England", "pt-BR", t)).toBe("Inglaterra");
    expect(nationalityDisplayName("Germany", "pt-BR", t)).toBe("Alemanha");
    expect(nationalityDisplayName("Germany", "en", t)).toBe("Germany");
    expect(nationalityDisplayName("Atlantis", "pt-BR", t)).toBe("Atlantis");
  });
});

describe("competitionName — estaduais", () => {
  test("gives the traditional name of a state championship", () => {
    expect(competitionName("est_sp", [], "pt-BR")).toBe("Campeonato Paulista");
    expect(competitionName("est_rj", [], "en")).toBe("Campeonato Carioca");
    expect(competitionName("est_df", [], "en")).toBe("Campeonato Brasiliense");
    expect(competitionName("est_rs", [], "pt-BR")).toBe("Campeonato Gaúcho");
  });
  test("falls back to Estadual (UF) for an unknown state", () => {
    expect(competitionName("est_xx", [], "en")).toBe("Estadual (XX)");
  });
  test("every one of the 27 states has a name", () => {
    expect(Object.keys(STATE_NAMES)).toHaveLength(27);
  });
});
