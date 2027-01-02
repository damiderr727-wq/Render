'use strict';
const TOUCH = { on: 'ontouchstart' in window };
const KEYS = { move: ['Laufen: linker Daumen, irgendwo auf der linken Seite.', 'Laufen: Pfeiltasten oder A und D.'], jump: ['Springen: der große Knopf. Länger halten, höher springen.', 'Springen: Leertaste. Länger halten, höher springen.'], atk: ['Hieb: nach oben und, im Sprung, nach unten zielen. Wer von oben trifft, prallt ab.', 'Hieb: J oder X. Mit Oben oder, im Sprung, Unten zielen. Wer von oben trifft, prallt ab.'], kern: ['Kern antippen: ein Stoß. Kern halten: eine Flamme heilen. Beides kostet Resonanz, und die holst du dir mit Hieben.', 'L oder C antippen: ein Kernstoß. Halten: eine Flamme heilen. Resonanz holst du dir mit Hieben.'], dash: ['Zu weit für einen Sprung. Tief im Westen schläft jemand, der den Takt kennt.', null], slam: ['Der Boden hier ist rissig. Mit dem richtigen Ton gibt er nach.', null], wall: ['Die Schächte hier sind hoch. Der Kantor im Osten weiß, wie Stein zuhört.', null], interact: ['', ''] };
const signText = t => { const k = KEYS[t]; return k[TOUCH.on || !k[1] ? 0 : 1]; };
const hintText = a => TOUCH.on ? { dash: 'Stoß-Knopf: nach vorn, auch in der Luft.', slam: 'In der Luft den Daumen nach unten ziehen und Stoß drücken. Bricht rissigen Boden.', wall: 'Gegen eine Wand drücken, um zu haften. Dann springen.', double: 'In der Luft noch einmal springen.' }[a] : { dash: 'K oder Umschalt: nach vorn, auch in der Luft.', slam: 'In der Luft: Unten und K. Bricht rissigen Boden.', wall: 'Gegen eine Wand drücken, um zu haften. Dann springen.', double: 'In der Luft noch einmal springen.' }[a];
const LORE = {
  intro: ['Es gab einen Ort, der sicher war.\nVerborgen unter dem Fels. Die Letzten ihrer Art.', 'Dann kam die Krankheit. Die Hülle, die uns zusammenhält, bekam Risse.\nWer sie verliert, verlischt.', 'Die Alten sagten: Bleib.\nAber bleiben hieß nur: langsamer verlöschen.', 'Die Antwort liegt im Kernschatten.\nWo die Sonne schwarz steht. Wo er wartet.', 'Also ging sie.'],
  hain1: 'Hier sang die Welt sich selbst. Jetzt hält sie nur noch den Atem an.',
  hain2: 'Die Wurzeln haben den Ton behalten. Sie geben ihn nur nicht mehr heraus.',
  kronen: 'Ganz oben tragen die Äste noch. Sie haben das Lauschen nie aufgegeben.',
  br1: 'Tausend Schritte über nichts. Sie haben gewusst, wie man so etwas baut. Wofür, steht nirgends.',
  br2: 'Einer musste auf dem Pfeiler stehen, damit er hält. Niemand hat ihm gesagt, dass es vorbei ist.',
  ka1: 'Wir sind nicht geblieben, weil es hier sicher ist. Wir sind geblieben, weil wir hier gehört werden.',
  ka2: 'Götter wurden hier nicht angebetet. Sie wurden hier geübt.',
  turm: 'Dreizehn Glocken. Zwölf für die, die aufstiegen. Die dreizehnte läutet für den, der es nicht verdient hat.',
  krypta: 'Leib hier. Geist dort. Dazwischen die Flamme. So liegt jeder Göttergeborene, schon bevor er stirbt.',
  skript: 'Der Aufstieg braucht beides, Leib und Geist, für einen Herzschlag vereint. Wem nur eines gelingt, der verschwindet nicht. Er bleibt übrig.',
  kav1: 'Tropfen sind der langsamste Takt, den es gibt. Und der einzige, der nie aussetzt.',
  kav2: 'Das Licht hier gehört niemandem. Es ist übrig geblieben, als die Stadt sich selbst verbrannte.',
  asche: 'Das war kein Krieg. Alle wollten gleichzeitig hinauf.',
  vorhof: 'Einer von ihnen war zu schwach. Also wartete er, bis ein anderer den Weg fast gegangen war, und nahm ihm den letzten Schritt.',
  garten: 'Was von jenem Schritt übrig blieb, kroch hierher. Es war das erste von uns. Es hat auf keinen Namen gehört.',
  seal: ['Der Leib erinnert sich an jeden Fall. Und steht auf.', 'Eine Stimme braucht jemanden, der sie nicht unterbricht.', 'Die Hülle bricht nicht. Sie öffnet sich.', 'Die Flamme war nie eingesperrt. Sie hat gewartet.'],
  echo1: ['Du riechst nach Zuhause. Nach Stein und wenig Licht.', 'Ich war vor dir hier. Ich bin bis zur Brücke gekommen.', 'Sag ihnen nicht, wie kurz das war.'],
  echo2: ['Wir haben alles aufgeschrieben. Jeden, der aufstieg.', 'Bei einem steht ein anderer Name unter der Farbe. Ich habe ihn freigekratzt.', 'Dann wurde es dunkel über der Stadt.'],
  echo3: ['Siehst du dich im Wasser? Sieh genauer hin.', 'Das Bild bewegt sich ein wenig später als du.', 'Das ist dein Geist. Er kommt nach. Er kommt immer nach.'],
  echo4: ['Vier Zeichen. Leib, Stimme, Hülle, Flamme.', 'Wer sie trägt, muss keinen Gott ersetzen.', 'Sie wird dir nicht glauben. Sie hat zu lange allein gewartet.'],
  schnecke: ['Oh. Kundschaft. Auf zwei Beinen sogar.', 'Ich bin Mirr. Das Haus ist meins, der Laden ist drin, die Preise sind fair.', 'Ich nehme Scherben. Die klingen noch ein bisschen.'],
  erste: ['Du hast ihn vom Thron geholt.', 'Ich habe ihm zugesehen. So lange. Er hat meinen Schritt genommen und ist damit gestolpert.', 'Jetzt ist der Platz leer, und du stehst davor. So fängt es an. So fing es immer an.', 'Zeig mir, dass du etwas anderes bist.'],
  ende1: ['Der Thron bleibt nicht leer.', 'Sie setzt sich, nur um kurz Luft zu holen. Die Risse in der Hülle schließen sich.', 'Über dem Land der Sonnenfinsternis steht wieder eine Sonne. Sie ist schwarz.', 'Irgendwo unter dem Fels bekommt eine andere Hülle ihren ersten Riss.'],
  ende2: ['Leib, Stimme, Hülle, Flamme.', 'Die Erste legt ihre Hand in Cadences Hand. Es ist dieselbe Hand.', 'Niemand steigt auf. Die Sonne zieht weiter, als hätte sie nur darauf gewartet.', 'Im Hain hält die Welt den Atem nicht mehr an.'],
};
function larveSays() {
  const S = G.save, b = S.boss; if (!S.lore.larve) { S.lore.larve = 1; return ['Du bist von unten. Von da, wo es noch sicher hieß.', 'Deine Hülle hat Risse, Kind. Ich höre sie.', 'Nach Osten geht es hinauf, zur Brücke. Aber der Stamm ist hohl und die Wege sind lang. Hol dir zuerst den Takt des Hirten. Er schläft unter uns, im Westen.']; }
  if (!b.hirt) return ['Der Hirt schläft im Wurzelgrund. Geh durch den Boden der Lichtung und dann nach Westen.', 'Er stürmt geradeaus. Das konnte er immer am besten.']; if (!b.waechter) return ['Du hast seinen Takt. Dann trägt dich der hohle Stamm. Über ihm beginnt die Brücke.']; if (!b.kantor) return ['Der Wächter ist still geworden? Dann ist die Kathedrale offen. Der Kantor spielt noch. Warte, bis seine Hände müde sind.'];
  if (!b.weberin) return ['Unter der Kathedrale ist der Boden dünn. Dort unten spinnt jemand aus Licht.']; if (!b.gott) return S.seals.length < 4 ? [`Du trägst ${S.seals.length} von vier Zeichen. Ich würde nicht ohne alle gehen.`, 'Oben in den Kronen. Unter den Pfeilern. In der Geode. Und dort, wo die Erste ihren Garten hatte.'] : ['Alle vier. Dann weißt du mehr als ich.', 'Geh durch den Glockenturm hinauf. Und komm nicht als Gott zurück.']; return ['Hörst du das? Es atmet wieder.'];
}
