/** Official first-party review ledger for post-v1 historical Daily boards. */
export interface DailySourceReview {
  reviewedAt: string;
  sources: { publisher: string; url: string; supports: string[] }[];
}

const NFL_2012_DRAFT = "https://www.nfl.com/news/2012-nfl-team-by-team-draft-09000d5d828b16aa";
const SEA_DRAFT_HISTORY = "https://www.seahawks.com/draft/all-time-picks/";
const KC_FIRST_ROUNDS = "https://www.chiefs.com/news/a-look-back-at-every-first-round-draft-pick-in-chiefs-history-x7729";
const KC_THIRD_ROUNDS = "https://www.chiefs.com/news/a-look-back-at-every-third-round-draft-pick-in-chiefs-history-x7984";
const NFL_DRAFT_TRADES = "https://www.nfl.com/photos/top-draft-trades-in-nfl-history-0ap3000000653023";
const SF_ALL_TIME = "https://www.49ers.com/news/montana-rice-top-all-time-list-2242549";

export const DAILY_SOURCE_LEDGER: Record<string, DailySourceReview> = {
  "kuechly-2012-pick9": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Carolina Panthers", url: "https://www.panthers.com/news/panthers-pick-lb-kuechly-in-first-round-7245036", supports: ["Kuechly was available and selected ninth"] },
      { publisher: "Carolina Panthers", url: "https://www.panthers.com/news/luke-kuechly-had-all-the-answers-at-the-2012-scouting-combine-panthers", supports: ["Defensive Rookie of the Year", "Defensive Player of the Year in his second season"] },
      { publisher: "NFL", url: NFL_2012_DRAFT, supports: ["2012 first-round order and selection"] },
    ],
  },
  "wagner-2012-pick47": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Seattle Seahawks", url: SEA_DRAFT_HISTORY, supports: ["Wagner selected in round two at pick 47"] },
      { publisher: "NFL", url: NFL_2012_DRAFT, supports: ["2012 selection and draft order"] },
      { publisher: "Seattle Seahawks", url: "https://www.seahawks.com/news/seahawks-agree-to-terms-with-bobby-wagner", supports: ["long-term defensive leadership", "championship-era role"] },
    ],
  },
  "wilson-2012-pick75": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Seattle Seahawks", url: SEA_DRAFT_HISTORY, supports: ["Wilson selected in round three at pick 75"] },
      { publisher: "NFL", url: NFL_2012_DRAFT, supports: ["2012 selection and draft order"] },
      { publisher: "Seattle Seahawks", url: "https://www.seahawks.com/news/the-best-plays-moments-of-russell-wilson-s-seahawks-career", supports: ["rookie starting job", "Super Bowl championship quarterback"] },
    ],
  },
  "mack-2014-pick5": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Las Vegas Raiders", url: "https://www.raiders.com/news/raiders-2014-draft-recap-13003557", supports: ["Mack selected fifth"] },
      { publisher: "Las Vegas Raiders", url: "https://www.raiders.com/news/recapping-the-raiders-2014-draft-class-14688438", supports: ["16 rookie starts", "84 tackles and four sacks in official team statistics"] },
      { publisher: "NFL", url: "https://www.nfl.com/draft/tracker/2014/rounds/1", supports: ["2014 first-round order"] },
    ],
  },
  "carr-2014-pick36": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Las Vegas Raiders", url: "https://www.raiders.com/news/oakland-raiders-quarterback-derek-carr-shares-his-combine-experience-18596841", supports: ["Carr selected 36th in 2014"] },
      { publisher: "Las Vegas Raiders", url: "https://www.raiders.com/news/recapping-the-raiders-2014-draft-class-14688438", supports: ["rookie starting role"] },
    ],
  },
  "fisher-2013-pick1": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Kansas City Chiefs", url: "https://www.chiefs.com/news/chiefs-select-ol-eric-fisher-with-first-pick-9968066", supports: ["Fisher selected first overall", "club's best-player evaluation"] },
      { publisher: "Kansas City Chiefs", url: KC_FIRST_ROUNDS, supports: ["long-term starting tenure", "Pro Bowl recognition"] },
    ],
  },
  "mahomes-2017-pick10": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Kansas City Chiefs", url: KC_FIRST_ROUNDS, supports: ["trade from 27 to 10", "Mahomes selection", "MVP and championship outcomes"] },
      { publisher: "NFL", url: NFL_DRAFT_TRADES, supports: ["trade package and draft position"] },
    ],
  },
  "kelce-2013-pick63": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Kansas City Chiefs", url: KC_THIRD_ROUNDS, supports: ["Kelce selected 63rd", "rookie knee injury", "franchise and championship impact"] },
      { publisher: "Kansas City Chiefs", url: "https://www.chiefs.com/team/players-roster/travis-kelce/career", supports: ["career record and championship summary"] },
    ],
  },
  "charles-2008-pick73": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Kansas City Chiefs", url: KC_THIRD_ROUNDS, supports: ["Charles selected 73rd", "franchise career rushing record"] },
      { publisher: "Kansas City Chiefs", url: "https://www.chiefs.com/news/jamaal-charles-announces-retirement-as-a-chief", supports: ["career rushing record", "career efficiency"] },
    ],
  },
  "shields-1993-pick74": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Kansas City Chiefs", url: KC_THIRD_ROUNDS, supports: ["Shields selected 74th", "223 consecutive starts", "12 Pro Bowls", "Hall of Fame"] },
      { publisher: "Kansas City Chiefs", url: "https://www.chiefs.com/hallofhonor/players/willshields", supports: ["durability, honors and Hall of Fame career"] },
    ],
  },
  "gonzalez-1997-pick13": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Kansas City Chiefs", url: KC_FIRST_ROUNDS, supports: ["trade up to pick 13", "franchise receiving records", "Hall of Fame"] },
      { publisher: "NFL", url: NFL_DRAFT_TRADES, supports: ["trade and draft position"] },
    ],
  },
  "montana-1979-pick82": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "San Francisco 49ers", url: SF_ALL_TIME, supports: ["Montana selected 82nd", "four championships", "Hall of Fame"] },
      { publisher: "NFL", url: "https://www.nfl.com/photos/top-50-draft-picks-in-nfl-history-0ap3000000478222", supports: ["draft value, championships and Hall of Fame career"] },
    ],
  },
  "rice-1985-pick16": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "San Francisco 49ers", url: SF_ALL_TIME, supports: ["Rice selected 16th", "career receiving records", "Hall of Fame"] },
      { publisher: "NFL", url: NFL_DRAFT_TRADES, supports: ["trade from 28 to 16"] },
      { publisher: "San Francisco 49ers", url: "https://www.49ers.com/news/jerry-rice-owns-most-unbreakable-record-in-nfl-history-15469450", supports: ["career receptions, receiving yards and touchdown records"] },
    ],
  },
  "brady-2000-pick199": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "New England Patriots", url: "https://www.patriots.com/news/tom-brady-bio", supports: ["Brady selected in round six at pick 199", "college starting experience", "six New England championships"] },
      { publisher: "New England Patriots", url: "https://www.patriots.com/video/25th-anniversary-of-tom-brady-s-199-overall-draft-selection-by-the-patriots-in-2000-nfl-draft", supports: ["pick number and date", "six New England championships"] },
    ],
  },
  "lewis-1996-pick26": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "NFL", url: "https://www.nfl.com/news/ravens-legend-ray-lewis-named-to-nfl-all-time-team-0ap3000001080894", supports: ["Baltimore's second-ever selection at pick 26", "13 Pro Bowls", "two Defensive Player of the Year awards", "two championships and Super Bowl MVP"] },
      { publisher: "NFL", url: "https://www.nfl.com/news/linebacker-finalists-announced-for-nfl-100-all-time-team-0ap3000001080712", supports: ["1996 pick number", "championships and individual honors"] },
    ],
  },
  "watt-2017-pick30": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Pittsburgh Steelers", url: "https://www.steelers.com/team/transactions/2017", supports: ["Watt selected 30th overall in 2017"] },
      { publisher: "Pittsburgh Steelers", url: "https://www.steelers.com/news/watt-wins-ap-defensive-player-of-the-year", supports: ["2021 Defensive Player of the Year", "22.5 sacks", "2017 All-Rookie Team"] },
    ],
  },
};
