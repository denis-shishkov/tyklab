# frozen_string_literal: true
# Read status by default. Only the exact original build 19 can be submitted.
require 'json'
require 'base64'
require 'openssl'
require 'net/http'
abort 'Usage: ruby testflight.rb [--submit-19]' unless [[], ['--submit-19']].include?(ARGV)
def encode(data)
  Base64.urlsafe_encode64(data, padding: false)
end
now = Time.now.to_i
header = {alg: 'ES256', kid: ENV.fetch('ASC_KEY_ID'), typ: 'JWT'}
claims = {iss: ENV.fetch('ASC_ISSUER_ID'), iat: now - 20, exp: now + 600, aud: 'appstoreconnect-v1'}
payload = [header, claims].map { |x| encode(JSON.generate(x)) }.join('.')
key = OpenSSL::PKey.read(File.binread(ENV.fetch('ASC_KEY_PATH')))
signature = OpenSSL::ASN1.decode(key.sign('SHA256', payload)).value.map do |n|
  [n.value.to_s(16).rjust(64, '0')].pack('H*')
end.join
TOKEN = payload + '.' + encode(signature)
def api(path, body = nil)
  uri = URI('https://api.appstoreconnect.apple.com/v1/' + path)
  req = (body ? Net::HTTP::Post : Net::HTTP::Get).new(uri)
  req['Authorization'] = 'Bearer ' + TOKEN
  if body
    req['Content-Type'] = 'application/json'
    req.body = JSON.generate(body)
  end
  res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 12, read_timeout: 35) { |http| http.request(req) }
  json = JSON.parse(res.body)
  abort "ASC #{res.code} #{Array(json['errors']).map { |e| e['code'] }.join(', ')}" unless res.is_a?(Net::HTTPSuccess)
  abort 'Incomplete ASC page. Check manually.' if json.dig('links', 'next')
  json.fetch('data')
end
app = '6851887588'
id = '127f346e-dfaf-4306-9fba-4c7343525d3c'
groups = api("apps/#{app}/betaGroups?limit=100")
group = groups.find { |x| x.dig('attributes','name') == 'ТыкЛаб · Открытое тестирование' }
abort 'Check external group' unless group && group.dig('attributes','isInternalGroup') == false
members = api("betaGroups/#{group['id']}/builds?limit=100").map { |b| b['id'] }
builds = api('builds?' + URI.encode_www_form('filter[app]' => app, 'limit' => 100))
target = builds.find { |b| b['id'] == id }
abort 'Missing build 19' unless target && target.dig('attributes','version') == '19'
blockers = []
ready = false
builds.each do |b|
  a = b.fetch('attributes')
  v = a['version']
  blockers << v if b['id'] != id && (v !~ /\A\d+\z/ || v.to_i >= 19)
  next if a['expired'] && b['id'] != id
  valid = a['processingState'] == 'VALID' && a['expired'] == false
  detail = valid ? api("builds/#{b['id']}/buildBetaDetail").fetch('attributes') : {}
  state = detail['externalBuildState']
  member = members.include?(b['id'])
  puts [v, a['processingState'], detail['internalBuildState'], state, "externalGroup=#{member}", a['expirationDate']].join(' ')
  if b['id'] == id
    ready = valid && member && state == 'READY_FOR_BETA_SUBMISSION'
    puts group.dig('attributes','publicLink') if group.dig('attributes','publicLinkEnabled') && member && state == 'IN_BETA_TESTING'
  elsif state.to_s.match?(/REVIEW|REJECT/)
    blockers << v
  end
end
puts "Check other builds first: #{blockers.uniq.join(', ')}" unless blockers.empty?
exit if ARGV.empty?
abort 'No submission. Check ASC.' unless ready && blockers.empty?
result = api('betaAppReviewSubmissions', data: {type: 'betaAppReviewSubmissions', relationships: {build: {data: {type: 'builds', id: id}}}})
puts result.dig('attributes','betaReviewState') || 'Submission created. Check ASC.'
