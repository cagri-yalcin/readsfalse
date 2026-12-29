// yaml.v3, which Docker Compose and many other tools in Go are built on.
package main

import (
	"bufio"
	"encoding/hex"
	"fmt"
	"os"
	"strconv"
	"time"

	"gopkg.in/yaml.v3"
)

func say(v any) string {
	switch x := v.(type) {
	case nil:
		return "n"
	case bool:
		if x {
			return "b:1"
		}
		return "b:0"
	case int, int64, uint64:
		return fmt.Sprintf("i:%d", x)
	case float64:
		return "f:" + strconv.FormatFloat(x, 'g', -1, 64)
	case time.Time:
		return "d"
	case string:
		return "s:" + hex.EncodeToString([]byte(x))
	}
	return "other"
}

func main() {
	in := bufio.NewScanner(os.Stdin)
	for in.Scan() {
		text, _ := hex.DecodeString(in.Text()[1:])
		var doc map[string]any
		if yaml.Unmarshal([]byte("key: "+string(text)+"\n"), &doc) != nil {
			fmt.Println("error")
			continue
		}
		fmt.Println(say(doc["key"]))
	}
}
