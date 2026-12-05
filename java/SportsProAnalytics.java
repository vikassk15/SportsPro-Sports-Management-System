import java.nio.file.*;
import java.util.*;

/** SportsPro analytics in Java: scoring rules, standings, Elo and Monte Carlo (no external libraries). */
public class SportsProAnalytics {

    static class Team { final String id, name; Team(String id, String name) { this.id = id; this.name = name; } }

    static class Match {
        final String teamA, teamB, date, time, status; final List<int[]> sets;
        Match(String a, String b, String date, String time, String status, List<int[]> sets) {
            teamA = a; teamB = b; this.date = date; this.time = time; this.status = status; this.sets = sets; }
        boolean completed() { return "Completed".equals(status); }
    }

    static class Row { final String id, name; int p, w, l, sw, sl, pf, pa, pts; Row(String id, String name) { this.id = id; this.name = name; } }

    static class Data { final List<Team> teams = new ArrayList<>(); final List<Match> matches = new ArrayList<>(); }

    /** Validates a scoreline such as "25-20, 23-25, 25-18, 25-21" against volleyball rules. */
    static List<int[]> parseSets(String text) {
        List<String> raw = new ArrayList<>();
        for (String p : text.split(",")) if (!p.trim().isEmpty()) raw.add(p.trim());
        if (raw.size() < 3 || raw.size() > 5) throw new IllegalArgumentException("enter 3 to 5 sets");
        List<int[]> sets = new ArrayList<>(); int a = 0, b = 0;
        for (int i = 0; i < raw.size(); i++) {
            String[] parts = raw.get(i).replace(':', '-').split("-");
            int x, y;
            try { x = Integer.parseInt(parts[0].trim()); y = Integer.parseInt(parts[1].trim()); }
            catch (RuntimeException e) { throw new IllegalArgumentException("set " + (i + 1) + ": use the format 25-20"); }
            int target = i == 4 ? 15 : 25, hi = Math.max(x, y), diff = Math.abs(x - y);
            if (hi < target || diff < 2 || (hi > target && diff != 2)) throw new IllegalArgumentException("set " + (i + 1) + " (" + raw.get(i) + ") is invalid");
            if (x > y) a++; else b++;
            if ((a == 3 || b == 3) && i < raw.size() - 1) throw new IllegalArgumentException("match ends once a team wins 3 sets");
            sets.add(new int[]{x, y});
        }
        if (Math.max(a, b) < 3) throw new IllegalArgumentException("one team must win 3 sets");
        return sets;
    }

    static int[] setsWon(List<int[]> sets) { int a = 0; for (int[] s : sets) if (s[0] > s[1]) a++; return new int[]{a, sets.size() - a}; }
    static double ratio(int x, int y) { return y != 0 ? (double) x / y : x * 1000.0; }
    static double winProb(double ra, double rb) { return 1 / (1 + Math.pow(10, (rb - ra) / 400)); }

    /** FIVB points: 3-0 / 3-1 win = 3, 3-2 win = 2, 2-3 loss = 1. Ties: wins, set ratio, point ratio. */
    static List<Row> standings(Data d) {
        Map<String, Row> rows = new LinkedHashMap<>();
        for (Team t : d.teams) rows.put(t.id, new Row(t.id, t.name));
        for (Match m : d.matches) {
            if (!m.completed()) continue;
            Row a = rows.get(m.teamA), b = rows.get(m.teamB); int[] sw = setsWon(m.sets);
            a.p++; b.p++; a.sw += sw[0]; a.sl += sw[1]; b.sw += sw[1]; b.sl += sw[0];
            for (int[] s : m.sets) { a.pf += s[0]; a.pa += s[1]; b.pf += s[1]; b.pa += s[0]; }
            Row win = sw[0] > sw[1] ? a : b, lose = win == a ? b : a;
            boolean close = Math.min(sw[0], sw[1]) == 2;
            win.w++; lose.l++; win.pts += close ? 2 : 3; lose.pts += close ? 1 : 0;
        }
        List<Row> out = new ArrayList<>(rows.values());
        out.sort((x, y) -> y.pts != x.pts ? y.pts - x.pts : y.w != x.w ? y.w - x.w
                : Double.compare(ratio(y.sw, y.sl), ratio(x.sw, x.sl)) != 0 ? Double.compare(ratio(y.sw, y.sl), ratio(x.sw, x.sl))
                : Double.compare(ratio(y.pf, y.pa), ratio(x.pf, x.pa)));
        return out;
    }

    static Map<String, Double> elo(Data d) {
        Map<String, Double> r = new LinkedHashMap<>();
        for (Team t : d.teams) r.put(t.id, 1500.0);
        List<Match> done = new ArrayList<>();
        for (Match m : d.matches) if (m.completed()) done.add(m);
        done.sort(Comparator.comparing((Match m) -> m.date + m.time));
        for (Match m : done) {
            int[] sw = setsWon(m.sets);
            double k = 32 * (1 + (Math.abs(sw[0] - sw[1]) - 1) * 0.15);
            double delta = k * ((sw[0] > sw[1] ? 1 : 0) - winProb(r.get(m.teamA), r.get(m.teamB)));
            r.put(m.teamA, r.get(m.teamA) + delta); r.put(m.teamB, r.get(m.teamB) - delta);
        }
        return r;
    }

    /** Replays the remaining fixtures many times; returns each team's chance (%) of finishing top. */
    static Map<String, Double> monteCarlo(Data d, int sims, long seed) {
        Random rnd = new Random(seed); Map<String, Double> r = elo(d); List<Row> base = standings(d);
        List<Match> left = new ArrayList<>();
        for (Match m : d.matches) if ("Upcoming".equals(m.status)) left.add(m);
        Map<String, Integer> titles = new LinkedHashMap<>();
        for (Row t : base) titles.put(t.id, 0);
        for (int s = 0; s < sims; s++) {
            Map<String, Integer> pts = new HashMap<>(), wins = new HashMap<>();
            for (Row t : base) { pts.put(t.id, t.pts); wins.put(t.id, t.w); }
            for (Match m : left) {
                double p = winProb(r.get(m.teamA), r.get(m.teamB));
                boolean aWins = rnd.nextDouble() < p;
                String win = aWins ? m.teamA : m.teamB, lose = aWins ? m.teamB : m.teamA;
                boolean close = rnd.nextDouble() < 0.5 - Math.abs(p - 0.5) * 0.8;
                pts.merge(win, close ? 2 : 3, Integer::sum); pts.merge(lose, close ? 1 : 0, Integer::sum); wins.merge(win, 1, Integer::sum);
            }
            String best = null; double bestTie = 0;
            for (Row t : base) {
                double tie = rnd.nextDouble();
                if (best == null || pts.get(t.id) > pts.get(best) || (pts.get(t.id).equals(pts.get(best)) && (wins.get(t.id) > wins.get(best)
                        || (wins.get(t.id).equals(wins.get(best)) && tie > bestTie)))) { best = t.id; bestTie = tie; }
            }
            titles.merge(best, 1, Integer::sum);
        }
        Map<String, Double> out = new LinkedHashMap<>();
        for (Row t : base) out.put(t.name, titles.get(t.id) * 100.0 / sims);
        return out;
    }

    /* ---------- tiny JSON parser so the project needs no libraries ---------- */
    static class Json {
        private final String s; private int i;
        Json(String s) { this.s = s; }
        static Object parse(String text) { return new Json(text).value(); }
        void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
        Object value() {
            ws(); char c = s.charAt(i);
            if (c == '{') { Map<String, Object> m = new LinkedHashMap<>(); i++; ws();
                if (s.charAt(i) == '}') { i++; return m; }
                while (true) { ws(); String k = str(); ws(); i++; m.put(k, value()); ws(); if (s.charAt(i++) == '}') return m; } }
            if (c == '[') { List<Object> l = new ArrayList<>(); i++; ws();
                if (s.charAt(i) == ']') { i++; return l; }
                while (true) { l.add(value()); ws(); if (s.charAt(i++) == ']') return l; } }
            if (c == '"') return str();
            if (s.startsWith("true", i)) { i += 4; return true; }
            if (s.startsWith("false", i)) { i += 5; return false; }
            if (s.startsWith("null", i)) { i += 4; return null; }
            int st = i; while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            return Double.parseDouble(s.substring(st, i));
        }
        String str() {
            StringBuilder b = new StringBuilder(); i++;
            while (s.charAt(i) != '"') { char c = s.charAt(i++);
                if (c == '\\') { char n = s.charAt(i++);
                    if (n == 'n') b.append('\n'); else if (n == 't') b.append('\t');
                    else if (n == 'u') { b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; } else b.append(n);
                } else b.append(c); }
            i++; return b.toString();
        }
    }

    @SuppressWarnings("unchecked")
    static Data load(String path) throws Exception {
        Map<String, Object> root = (Map<String, Object>) Json.parse(new String(Files.readAllBytes(Paths.get(path)), "UTF-8"));
        Data d = new Data();
        for (Object o : (List<Object>) root.get("teams")) { Map<String, Object> t = (Map<String, Object>) o; d.teams.add(new Team((String) t.get("id"), (String) t.get("name"))); }
        for (Object o : (List<Object>) root.get("matches")) {
            Map<String, Object> m = (Map<String, Object>) o; List<int[]> sets = new ArrayList<>();
            for (Object so : (List<Object>) m.get("sets")) { List<Object> p = (List<Object>) so; sets.add(new int[]{((Number) p.get(0)).intValue(), ((Number) p.get(1)).intValue()}); }
            d.matches.add(new Match((String) m.get("teamA"), (String) m.get("teamB"), (String) m.get("date"), (String) m.get("time"), (String) m.get("status"), sets));
        }
        return d;
    }

    public static void main(String[] args) throws Exception {
        if (args.length < 1) { System.out.println("Usage: java SportsProAnalytics volleypro-data.json [simulations]"); return; }
        Data d = load(args[0]); int sims = args.length > 1 ? Integer.parseInt(args[1]) : 5000;
        Map<String, Double> ratings = elo(d);
        System.out.printf("%-3s%-22s%3s%3s%3s%5s%7s%n", "#", "Team", "P", "W", "L", "Pts", "Elo");
        int i = 1;
        for (Row r : standings(d)) System.out.printf("%-3d%-22s%3d%3d%3d%5d%7.0f%n", i++, r.name, r.p, r.w, r.l, r.pts, ratings.get(r.id));
        System.out.printf("%nChampionship odds (%,d simulations):%n", sims);
        monteCarlo(d, sims, 42).entrySet().stream().sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
            .forEach(e -> System.out.printf("  %-22s%6.1f%%  %s%n", e.getKey(), e.getValue(), "#".repeat((int) Math.round(e.getValue() / 2.5))));
    }
}
