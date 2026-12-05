import java.util.*;

/** Plain-Java unit tests (no JUnit needed): run with `java ScoringTests`. */
public class ScoringTests {
    static int failed = 0, total = 0;
    static void check(String name, boolean ok) { total++; if (!ok) failed++; System.out.println((ok ? "PASS  " : "FAIL  ") + name); }
    static boolean invalid(String s) { try { SportsProAnalytics.parseSets(s); return false; } catch (IllegalArgumentException e) { return true; } }

    static SportsProAnalytics.Data sample(String sets) {
        SportsProAnalytics.Data d = new SportsProAnalytics.Data();
        d.teams.add(new SportsProAnalytics.Team("a", "Alpha")); d.teams.add(new SportsProAnalytics.Team("b", "Beta"));
        d.matches.add(new SportsProAnalytics.Match("a", "b", "2026-01-01", "10:00", "Completed", SportsProAnalytics.parseSets(sets)));
        return d;
    }

    public static void main(String[] args) {
        check("valid straight sets", SportsProAnalytics.parseSets("25-20, 25-22, 25-18").size() == 3);
        check("deuce set 26-24 accepted", SportsProAnalytics.parseSets("26-24, 25-20, 25-23").get(0)[0] == 26);
        check("deuce set 27-24 rejected", invalid("27-24, 25-20, 25-23"));
        check("fifth set 16-14 accepted", SportsProAnalytics.parseSets("25-20, 20-25, 25-20, 20-25, 16-14").size() == 5);
        check("fifth set 15-14 rejected", invalid("25-20, 20-25, 25-20, 20-25, 15-14"));
        check("match stops at three sets", invalid("25-20, 25-20, 25-20, 25-20"));
        check("too few sets rejected", invalid("25-20, 25-20"));
        List<SportsProAnalytics.Row> s1 = SportsProAnalytics.standings(sample("25-20, 25-20, 25-20"));
        check("3-0 gives 3 and 0 points", s1.get(0).pts == 3 && s1.get(1).pts == 0);
        List<SportsProAnalytics.Row> s2 = SportsProAnalytics.standings(sample("25-20, 20-25, 25-20, 20-25, 15-13"));
        check("3-2 gives 2 and 1 points", s2.get(0).pts == 2 && s2.get(1).pts == 1);
        Map<String, Double> r = SportsProAnalytics.elo(sample("25-20, 25-20, 25-20"));
        check("Elo is zero-sum and winner gains", Math.abs(r.get("a") + r.get("b") - 3000) < 1e-9 && r.get("a") > 1500);
        check("win probability is symmetric", Math.abs(SportsProAnalytics.winProb(1600, 1500) + SportsProAnalytics.winProb(1500, 1600) - 1) < 1e-9);
        double sum = 0; for (double v : SportsProAnalytics.monteCarlo(sample("25-20, 25-20, 25-20"), 500, 42).values()) sum += v;
        check("title odds add up to 100%", Math.abs(sum - 100) < 1e-9);
        System.out.println("\n" + (total - failed) + "/" + total + " tests passed");
        if (failed > 0) System.exit(1);
    }
}
