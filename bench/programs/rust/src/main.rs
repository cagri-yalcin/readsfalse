use serde_yaml::Value;
use std::io::BufRead;

fn say(v: &Value) -> String {
    match v {
        Value::Null => "n".into(),
        Value::Bool(b) => format!("b:{}", *b as u8),
        Value::Number(n) if n.is_f64() => format!("f:{:?}", n.as_f64().unwrap()),
        Value::Number(n) => format!("i:{n}"),
        Value::String(s) => format!("s:{}", s.bytes().map(|b| format!("{b:02x}")).collect::<String>()),
        _ => "other".into(),
    }
}

fn main() {
    for line in std::io::stdin().lock().lines() {
        let line = line.unwrap();
        let bytes = (1..line.len()).step_by(2).map(|i| u8::from_str_radix(&line[i..i + 2], 16).unwrap()).collect();
        let doc = format!("key: {}\n", String::from_utf8(bytes).unwrap());
        println!("{}", serde_yaml::from_str::<Value>(&doc).map_or("error".into(), |v| say(&v["key"])));
    }
}
