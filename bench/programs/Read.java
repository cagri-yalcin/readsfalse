import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

/** SnakeYAML, which Spring reads application.yml with. */
public class Read {
  static String say(Object v) {
    if (v == null) return "n";
    if (v instanceof Boolean b) return b ? "b:1" : "b:0";
    if (v instanceof Double d) return "f:" + d;
    if (v instanceof Number) return "i:" + v;
    if (v instanceof Date) return "d";
    return v instanceof String s ? "s:" + HexFormat.of().formatHex(s.getBytes(StandardCharsets.UTF_8)) : "other";
  }
  public static void main(String[] a) throws Exception {
    BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
    Yaml yaml = new Yaml(new SafeConstructor(new LoaderOptions()));
    for (String l; (l = in.readLine()) != null; ) {
      String out;
      try {
        out = say(((Map<?, ?>) yaml.load("key: " + new String(HexFormat.of().parseHex(l.trim().substring(1)), StandardCharsets.UTF_8) + "\n")).get("key"));
      } catch (RuntimeException e) {
        out = "error";
      }
      System.out.println(out);
    }
  }
}
