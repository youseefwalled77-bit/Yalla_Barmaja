#!/usr/bin/env bash
set -uo pipefail
BASE="http://127.0.0.1:3147"
ADMIN_PIN=$(grep -E '^ADMIN_PIN=' .env | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'")
[ -z "$ADMIN_PIN" ] && ADMIN_PIN="yalla2026"
H="x-admin-pin: $ADMIN_PIN"
PASS=0; FAIL=0
ok(){ echo "  [OK] $1"; PASS=$((PASS+1)); }
bad(){ echo "  [FAIL] $1 :: $2"; FAIL=$((FAIL+1)); }
expect(){ code="$1"; want="$2"; label="$3"; if [ "$code" = "$want" ]; then ok "$label ($code)"; else bad "$label" "got $code want $want"; fi; }
PORT=3147 npx next start -p 3147 >/tmp/e2e-server.log 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
for i in $(seq 1 60); do curl -sf $BASE/api/health >/dev/null && break; sleep 0.4; done

echo "=== 1. Pages (public) ==="
for p in / /store /store/checkout /projects /leaderboard /login /register /courses/python-from-zero /invoice/order/1; do
  s=$(curl -s -o /dev/null -w "%{http_code}" "$BASE$p"); expect "$s" "200" "page $p"
done
s=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/admin"); expect "$s" "200" "page /admin"
s=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/health"); expect "$s" "200" "health"

echo "=== 2. Auth gates ==="
s=$(curl -s -o /tmp/e2e-unauth.json -w "%{http_code}" $BASE/api/auth/me); expect "$s" "401" "auth/me without session"
s=$(curl -s -o /dev/null -w "%{http_code}" $BASE/api/admin/students); expect "$s" "401" "admin students without pin"
s=$(curl -s -o /dev/null -w "%{http_code}" $BASE/api/orders); expect "$s" "401" "admin orders without pin"
s=$(curl -s -o /dev/null -w "%{http_code}" $BASE/api/admin/projects); expect "$s" "401" "admin projects without pin"
s=$(curl -s -o /dev/null -w "%{http_code}" $BASE/api/leaderboard); expect "$s" "200" "leaderboard public"
s=$(curl -s -o /dev/null -w "%{http_code}" $BASE/api/certificates/FAKE); expect "$s" "404" "fake certificate rejected"

echo "=== 3. Register + login + redirect payload ==="
EMAIL_TIME=$(date +%s)
PHONE="0109${EMAIL_TIME: -7}"
PHONE="0109${EMAIL_TIME: -7}"
DIG=$(echo "$PHONE" | tr -d -c 0-9)
curl -s -D /tmp/e2e-reg-head.txt -o /tmp/e2e-reg.json -X POST $BASE/api/auth/register -H "Content-Type: application/json" \
 -d "{\"fullName\":\"اختبار شامل\",\"studentPhone\":\"$PHONE\",\"parentPhone\":\"01077778888\",\"age\":13,\"password\":\"TestAll123\"}" || true
python3 - <<'PY'
import json
try:
 d=json.load(open('/tmp/e2e-reg.json'))
 print("  register response:", {k:v for k,v in d.items() if k!='student'})
 assert 'student' in d, d
 assert d['student'].get('referralCode'), 'no referral code'
 print("  [OK] referral code created:", d['student']['referralCode'])
except Exception as e:
 print("  [FAIL] register:",e)
PY
COOKIE=$(grep -i '^set-cookie: yalla_student_session=' /tmp/e2e-reg-head.txt | head -1 | sed -E 's/^[^:]+: yalla_student_session=([^;]+).*/\1/' | tr -d '\r')
if [ -n "$COOKIE" ]; then ok "session cookie issued"; else bad "session cookie" "missing"; fi

echo "=== 4. Me payload + gamification ==="
curl -sf $BASE/api/auth/me -H "Cookie: yalla_student_session=$COOKIE" > /tmp/e2e-me.json
python3 - <<'PY'
import json
d=json.load(open('/tmp/e2e-me.json'))
print("  me keys:", sorted(d.keys()))
assert 'gamify' in d and d['gamify'], "gamify missing"
assert d['gamify']['xp']>0, "login XP not granted"
assert d['gamify']['streakCurrent']>=1, "streak not started"
assert isinstance(d.get('certificates'),list), "certificates missing"
assert isinstance(d.get('projects'),list), "projects missing"
print("  [OK] gamify xp/streak/badges + certificates + projects in /me")
PY

echo "=== 5. Duplicate/banned gates ==="
s=$(curl -s -o /dev/null -w "%{http_code}" -X POST $BASE/api/auth/register -H "Content-Type: application/json" -d "{\"fullName\":\"تكرار\",\"studentPhone\":\"$PHONE\",\"parentPhone\":\"01077778888\",\"age\":13,\"password\":\"TestAll123\"}"); expect "$s" "409" "duplicate phone blocked"

echo "=== 6. Products + store order + delivery gate ==="
curl -sf $BASE/api/products > /tmp/e2e-products.json
python3 - <<'PY'
import json
p=json.load(open('/tmp/e2e-products.json'))['products']
print("  products:",len(p), [x['slug'] for x in p])
assert len(p)>=9, "starter kit missing"
assert any(x['type']=='kit' for x in p), "kit missing"
assert any(x['slug']=='scratch-notes' for x in p)
PY
s=$(curl -s -o /tmp/e2e-outside.json -w "%{http_code}" -X POST $BASE/api/orders -H "Content-Type: application/json" -d '{"customerName":"خارج المحافظة","phone":"01088887777","city":"القاهرة","address":"شارع طويل 12","items":[{"slug":"scratch-notes","quantity":1}]}'); expect "$s" "400" "outside South Sinai blocked"
curl -s -o /tmp/e2e-order.json -w "  order status %{http_code}\n" -X POST $BASE/api/orders -H "Content-Type: application/json" -H "Cookie: yalla_student_session=$COOKIE" -d '{"customerName":"اختبار شامل","phone":"01077778888","city":"شرم الشيخ","address":"حي النور شارع 9","items":[{"slug":"scratch-notes","quantity":2}]}'
OID=$(python3 -c "import json;print(json.load(open('/tmp/e2e-order.json')).get('order',{}).get('id',''))")
CODE=$(python3 -c "import json;print(json.load(open('/tmp/e2e-order.json')).get('order',{}).get('code',''))")

echo "=== 7. Invoices ==="
if [ -n "$OID" ]; then
 s=$(curl -s -o /tmp/e2e-inv.json -w "%{http_code}" "$BASE/api/invoices/order/$OID?code=$CODE&phone=01077778888"); expect "$s" "200" "order invoice by code+phone"
 s=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/invoices/order/$OID"); expect "$s" "401" "invoice without proof blocked"
 PAGE=$(curl -s "$BASE/invoice/order/$OID" | grep -c "فاتورة\|loading"); [ "$PAGE" -ge 1 ] && ok "invoice page shell renders" || bad "invoice page" "no invoice-card"
fi

echo "=== 8. Course booking + referral + XP + certificate ==="
curl -s -o /tmp/e2e-book.json -w "  booking status %{http_code}\n" -X POST $BASE/api/enrollments -H "Content-Type: application/json" -H "Cookie: yalla_student_session=$COOKIE" -d '{"courseSlug":"scratch-stars","bookingType":"course","preferredDate":"الأحد","preferredTime":"6 مساءً"}'
EID=$(python3 -c "import json;print(json.load(open('/tmp/e2e-book.json')).get('enrollment',{}).get('id',''))")
if [ -n "$EID" ]; then
 s=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/invoices/enrollment/$EID" -H "Cookie: yalla_student_session=$COOKIE"); expect "$s" "200" "enrollment invoice owner"
 curl -sf -X PATCH "$BASE/api/enrollments/$EID" -H "$H" -H "Content-Type: application/json" -d '{"paymentStatus":"confirmed","status":"confirmed"}' > /dev/null
 curl -sf $BASE/api/progress/scratch-stars -H "Cookie: yalla_student_session=$COOKIE" > /tmp/e2e-progress.json
 python3 - <<'PY'
import json
d=json.load(open('/tmp/e2e-progress.json'))
print("  progress totals:", d['summary']['totalLessons'], "access:", d['access'])
PY
 for n in $(python3 -c "import json;print(' '.join(str(l['number']) for l in json.load(open('/tmp/e2e-progress.json'))['lessons']))"); do
   curl -sf -X POST $BASE/api/progress/scratch-stars -H "Content-Type: application/json" -H "Cookie: yalla_student_session=$COOKIE" -d "{\"lessonNumber\":$n,\"completed\":true}" > /tmp/e2e-last.json
 done
 python3 - <<'PY'
import json
d=json.load(open('/tmp/e2e-last.json'))
print("  final progress:", d['summary']['completedLessons'],"/",d['summary']['totalLessons'])
assert d['summary']['completedLessons']==d['summary']['totalLessons'], "not all lessons completed"
assert d.get('certificateCode'), "no certificate issued at 100%"
assert d.get('gamify') and d['gamify']['xp']>0, "no gamify XP"
print("  [OK] certificate at 100%:", d['certificateCode'])
open('/tmp/e2e-cert.txt','w').write(d['certificateCode'])
PY
 CERT=$(cat /tmp/e2e-cert.txt 2>/dev/null || true)
 if [ -n "$CERT" ]; then
   s=$(curl -s -o /tmp/e2e-cert.json -w "%{http_code}" "$BASE/api/certificates/$CERT"); expect "$s" "200" "certificate API with QR"
   PAGE=$(curl -s "$BASE/cert/$CERT" | grep -c "$CERT"); [ "$PAGE" -ge 1 ] && ok "certificate verify page renders code" || bad "cert page" "code missing"
 fi
fi

echo "DEBUG H=[$H] ADMIN=[$ADMIN_PIN]"
echo "=== 9. Projects flow ==="
curl -s -o /tmp/e2e-proj.json -w "  project submit %{http_code}\n" -X POST $BASE/api/projects -H "Content-Type: application/json" -H "Cookie: yalla_student_session=$COOKIE" -d '{"title":"لعبة اختبار شاملة","kind":"game","description":"مشروع للاختبار","url":"https://example.com"}'
s=$(curl -s -o /dev/null -w "%{http_code}" $BASE/api/projects); expect "$s" "200" "public projects list"
curl -sf $BASE/api/admin/projects -H "$H" > /tmp/e2e-admin-proj.json
python3 - <<'PY'
import json
p=json.load(open('/tmp/e2e-admin-proj.json'))['projects']
found=[x for x in p if 'اختبار شاملة' in x['title']]
assert found, "project not in admin"
print("  [OK] project pending in admin:",found[0]['id'],found[0]['approved'])
open('/tmp/e2e-proj-id.txt','w').write(str(found[0]['id']))
PY
PID=$(cat /tmp/e2e-proj-id.txt)
curl -sf -X PATCH $BASE/api/admin/projects -H "$H" -H "Content-Type: application/json" -d "{\"id\":$PID,\"approved\":true,\"featured\":true}" > /dev/null
curl -sf $BASE/api/projects > /tmp/e2e-public-proj.json
python3 - <<'PY'
import json
p=json.load(open('/tmp/e2e-public-proj.json'))['projects']
assert any('اختبار شاملة' in x['title'] for x in p), "approved project not public"
print("  [OK] approved project appears in public hall of fame")
PY
PAGE=$(curl -s $BASE/projects | grep -c "اختبار شاملة"); [ "$PAGE" -ge 1 ] && ok "projects page renders approved project" || bad "projects page" "missing"

echo "=== 10. Admin digest + gamify leaderboard ==="
DID=$(python3 -c "import json;print(json.load(open('/tmp/e2e-reg.json'))['student']['id'])")
curl -sf "$BASE/api/admin/digest?studentId=$DID" -H "$H" > /tmp/e2e-digest.json
python3 - <<'PY'
import json
d=json.load(open('/tmp/e2e-digest.json'))
assert 'message' in d and 'whatsappUrl' in d
print("  [OK] weekly digest generated:", d['message'].splitlines()[1][:50])
PY
curl -sf $BASE/api/leaderboard > /tmp/e2e-lb.json
python3 - <<'PY'
import json
d=json.load(open('/tmp/e2e-lb.json'))
assert isinstance(d['top'],list)
print("  [OK] leaderboard top:",len(d['top']),"weekly:",len(d['weekly']))
PY

echo "=== 11. Dark mode + card ==="
HOMEPAGE_HTML=$(curl -s "$BASE/")
printf "%s" "$HOMEPAGE_HTML" | grep -q "yalla-theme" && ok "dark-mode anti-flash script present" || bad "dark mode" "script missing"
HOME_PAGE=$(printf "%s" "$HOMEPAGE_HTML" | grep -c "leaderboard\|المتصدرين"); [ "$HOME_PAGE" -ge 1 ] && ok "header links present" || bad "header links" "missing"
if [ -n "$DID" ]; then
 s=$(curl -s -o /tmp/e2e-card.svg -w "%{http_code}" "$BASE/api/card/$DID" -H "Cookie: yalla_student_session=$COOKIE"); expect "$s" "200" "student ID card SVG"
 head -c 40 /tmp/e2e-card.svg | grep -q svg && ok "card is SVG" || bad "card" "wrong content"
 s=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/card/999999" -H "Cookie: yalla_student_session=$COOKIE"); expect "$s" "401" "other student card blocked"
fi

echo
echo "================ RESULT ================"
echo "PASS=$PASS FAIL=$FAIL"
[ "$FAIL" -eq 0 ] && echo "ALL CHECKS PASSED" || echo "SOME CHECKS FAILED"
