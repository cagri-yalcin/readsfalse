<?php
// The yaml extension of PHP and Symfony.
require $argv[1];
use Symfony\Component\Yaml\Yaml;
function say(mixed $v): string {
    if ($v === null) return 'n';
    if (is_bool($v)) return 'b:' . (int) $v;
    if (is_int($v)) return "i:$v";
    if (is_float($v)) return 'f:' . (is_nan($v) ? 'nan' : var_export($v, true));
    return is_string($v) ? 's:' . bin2hex($v) : 'other';
}
while (($l = fgets(STDIN)) !== false) {
    $doc = 'key: ' . hex2bin(substr(trim($l), 1)) . "\n";
    $a = @yaml_parse($doc);
    try { $b = say(Yaml::parse($doc)['key']); } catch (Throwable) { $b = 'error'; }
    echo $a === false ? 'error' : say($a['key']), " $b\n";
}
