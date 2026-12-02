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
  "donald-2014-pick13": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Los Angeles Rams", url: "https://www.therams.com/team/transactions/2014", supports: ["Donald selected 13th overall in 2014"] },
      { publisher: "Los Angeles Rams", url: "https://www.therams.com/news/aaron-donald-announces-retirement", supports: ["Defensive Rookie of the Year", "three Defensive Player of the Year awards", "Super Bowl LVI championship"] },
    ],
  },
  "kupp-2017-pick69": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Los Angeles Rams", url: "https://www.therams.com/news/kupp-one-of-top-value-picks-in-2017-draft-20532905", supports: ["Kupp selected 69th overall", "Eastern Washington background"] },
      { publisher: "Los Angeles Rams", url: "https://www.therams.com/news/our-house-our-stories-cooper-kupp-s-triple-crown-winning-season", supports: ["receiving triple crown", "Super Bowl LVI MVP"] },
    ],
  },
  "kittle-2017-pick146": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "San Francisco 49ers", url: "https://www.49ers.com/news/san-francisco-49ers-draft-iowa-te-george-kittle-18801069", supports: ["Kittle selected 146th overall", "48 college receptions", "testing and blocking profile"] },
      { publisher: "San Francisco 49ers", url: "https://www.49ers.com/news/49ers-sign-te-kittle-to-four-year-extension", supports: ["franchise tight-end reception and yardage records", "All-Pro and Pro Bowl recognition"] },
    ],
  },
  "brown-2010-pick195": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Pittsburgh Steelers", url: "https://www.steelers.com/news/steelers-select-antonio-brown-in-the-sixth-round-2244289", supports: ["Brown selected 195th overall", "Central Michigan receiving and return production"] },
      { publisher: "Pittsburgh Steelers", url: "https://www.steelers.com/news/ultimatedraft-round-6-16988175", supports: ["21 receivers selected earlier", "first six-season receptions, yards, 1,000-yard seasons and Pro Bowls"] },
    ],
  },
  "purdy-2022-pick262": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "San Francisco 49ers", url: "https://www.49ers.com/news/brock-purdy-49ers-pick-262-nfl-draft-qb-quarterback-iowa-state-mr-irrelevant", supports: ["Purdy selected 262nd overall", "four-year Iowa State starter"] },
      { publisher: "San Francisco 49ers", url: "https://www.49ers.com/team/players-roster/brock-purdy/", supports: ["2022 PFWA All-Rookie recognition", "2023 Pro Bowl selection"] },
    ],
  },
  "prescott-2016-pick135": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Dallas Cowboys", url: "https://www.dallascowboys.com/news/qb-dak-prescott-drafted-in-fourth-round-to-develop-behind-tony-romo-403256", supports: ["Prescott selected 135th", "development plan behind Tony Romo", "college starting and touchdown production"] },
      { publisher: "Dallas Cowboys", url: "https://www.dallascowboys.com/news/more-honors-dak-prescott-named-nfl-offensive-rookie-of-the-year-427331", supports: ["13-3 rookie record", "rookie passing statistics", "Pro Bowl and Offensive Rookie of the Year"] },
    ],
  },
  "sherman-2011-pick154": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Seattle Seahawks", url: "https://www.seahawks.com/news/thursday-round-up-richard-sherman-remembers-his-2011-draft-day-experience-122251", supports: ["Sherman selected 154th", "25th corner selected"] },
      { publisher: "Seattle Seahawks", url: "https://50.seahawks.com/players/richard-sherman", supports: ["three straight first-team All-Pro selections", "consecutive Super Bowls and championship role"] },
    ],
  },
  "diggs-2015-pick146": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Minnesota Vikings", url: "https://www.vikings.com/history/all-time-draft-classes", supports: ["Diggs selected 146th", "pick acquired after trade downs"] },
      { publisher: "Minnesota Vikings", url: "https://www.vikings.com/news/early-look-vikings-at-saints-x5377", supports: ["61-yard Minneapolis Miracle touchdown", "29-24 divisional playoff win"] },
    ],
  },
  "jkelce-2011-pick191": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Philadelphia Eagles", url: "https://www.philadelphiaeagles.com/news/ranking-the-best-draft-picks-on-current-eagles-roster", supports: ["Kelce selected 191st", "trade that acquired the pick", "size and athletic evaluation"] },
      { publisher: "Philadelphia Eagles", url: "https://www.philadelphiaeagles.com/news/jason-kelce-announces-his-retirement", supports: ["13 seasons", "six All-Pro and seven Pro Bowl selections", "championship role"] },
    ],
  },
  "sharpe-1990-pick192": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Denver Broncos", url: "https://www.denverbroncos.com/news/the-broncos-top-late-round-picks-at-each-position", supports: ["Sharpe selected 192nd", "four first-team All-Pro selections", "career receiving record and consecutive championships"] },
      { publisher: "Denver Broncos", url: "https://www.denverbroncos.com/photos/draft-history-late-round-gems-15230786", supports: ["1990 seventh-round selection at pick 192"] },
    ],
  },
  "davis-1995-pick196": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Denver Broncos", url: "https://www.denverbroncos.com/news/the-broncos-top-late-round-picks-at-each-position", supports: ["Davis selected 196th", "2,000-yard MVP season", "Super Bowl MVP and first championship"] },
      { publisher: "Denver Broncos", url: "https://www.denverbroncos.com/photos/from-the-archive-the-denver-broncos-top-draft-steals-in-team-history", supports: ["injury concerns", "17th running back selected", "special-teams route to the roster"] },
    ],
  },
  "nalen-1994-pick218": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Denver Broncos", url: "https://www.denverbroncos.com/news/talent-shines-through-with-hidden-gems-12608421", supports: ["Nalen selected 218th in round seven", "center for two championship teams", "Ring of Fame"] },
      { publisher: "Denver Broncos", url: "https://www.denverbroncos.com/news/the-broncos-top-late-round-picks-at-each-position", supports: ["late-round center value and franchise role"] },
    ],
  },
  "colston-2006-pick252": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "New Orleans Saints", url: "https://www.neworleanssaints.com/draft/2006/", supports: ["Colston selected 252nd", "Saints had selected another receiver in round six"] },
      { publisher: "New Orleans Saints", url: "https://www.neworleanssaints.com/team/history/legends/marques-colston", supports: ["college shoulder injury", "six 1,000-yard seasons", "franchise receiving records and championship"] },
    ],
  },
  "zthomas-1996-pick154": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Miami Dolphins", url: "https://www.miamidolphins.com/news/zach-thomas-hall-of-fame", supports: ["Thomas selected 154th", "Defensive Rookie of the Year", "Pro Bowls, All-Pro selections and Hall of Fame"] },
      { publisher: "Miami Dolphins", url: "https://www.miamidolphins.com/hall-of-fame/zach-thomas/", supports: ["fifth-round development and Hall of Fame recognition"] },
    ],
  },
  "mathis-2003-pick138": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Indianapolis Colts", url: "https://www.colts.com/news/declassified-robert-mathis-todd-vasvari-bill-polian-nfl-draft-scouting", supports: ["third-round scouting grade", "future-fourth trade for pick 138", "size and motor evaluation"] },
      { publisher: "Indianapolis Colts", url: "https://www.colts.com/news/robert-mathis-ring-of-honor-lucas-oil-stadium-green-bay-packers", supports: ["123 franchise-record sacks", "sack-forced fumble record", "Super Bowl championship"] },
    ],
  },
  "edelman-2009-pick232": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "New England Patriots", url: "https://www.patriots.com/news/patriots-draft-board-112311", supports: ["Edelman selected 232nd", "Kent State background and receiver designation"] },
      { publisher: "New England Patriots", url: "https://www.patriots.com/news/patriots-wr-julian-edelman-announced-his-retirement", supports: ["quarterback-to-receiver conversion", "three championships", "Super Bowl MVP and franchise receiving rank"] },
    ],
  },
  "driver-1999-pick213": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Green Bay Packers", url: "https://www.packers.com/history/hof/donald-driver", supports: ["Driver selected 213th", "agent's expected undrafted market", "career reception and yardage records", "championship"] },
      { publisher: "Green Bay Packers", url: "https://www.packers.com/news/donald-driver-chosen-for-induction-into-black-college-football-hall-of-fame", supports: ["seventh-round selection", "Alcorn State background", "franchise records and Pro Bowls"] },
    ],
  },
  "jallen-2004-pick126": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Kansas City Chiefs", url: "https://www.chiefs.com/news/a-look-back-at-every-fourth-round-draft-pick-in-chiefs-history", supports: ["Allen selected 126th", "four-year Chiefs pressure production"] },
      { publisher: "Kansas City Chiefs", url: "https://www.chiefs.com/news/former-chiefs-defensive-end-jared-allen-inducted-into-pro-football-hall-of-fame", supports: ["43 Chiefs sacks", "2007 league sack lead", "All-Pro, Pro Bowl and Hall of Fame recognition"] },
    ],
  },
  "atkins-2010-pick120": {
    reviewedAt: "2026-11-30",
    sources: [
      { publisher: "Cincinnati Bengals", url: "https://www.bengals.com/history/draft/2010", supports: ["Atkins selected 120th in round four"] },
      { publisher: "Cincinnati Bengals", url: "https://www.bengals.com/team/ring-of-honor/geno-atkins", supports: ["size and disruption profile", "eight Pro Bowls", "two All-Pro selections", "75.5 sacks leading 2010s defensive tackles"] },
    ],
  },
};
