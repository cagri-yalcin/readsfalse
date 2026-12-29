# Psych, the YAML of Ruby.
require 'yaml'
require 'date'
def say(v)
  case v
  when nil then 'n'
  when true then 'b:1'
  when false then 'b:0'
  when Integer then "i:#{v}"
  when Float then "f:#{v.nan? ? 'nan' : v}"
  when Date, Time then 'd'
  when String then "s:#{v.unpack1('H*')}"
  else 'other'
  end
end
STDIN.each_line do |l|
  begin
    puts say(YAML.load("key: #{[l.strip[1..]].pack('H*').force_encoding('UTF-8')}\n", permitted_classes: [Date, Time, Symbol])['key'])
  rescue Psych::Exception, ArgumentError
    puts 'error'
  end
end
