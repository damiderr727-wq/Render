// Handlung: Gegenstaende, Schriftstuecke, Stellen zum Untersuchen, Gegner, Raetsel. Reine Beschreibung;
// "s" ist das laufende Spiel (spiel.js) und bietet hat/gib/nimm/sag/lies/merk/weiss/... an.
export const DATEN = {
  batterien: { n: 'Batterien', d: 'Zwei Stück, noch in Ordnung. Das Haltbarkeitsdatum liegt zehn Jahre nach der Schließung.', m: 'batterien' },
  taschenlampe: { n: 'Taschenlampe', d: 'Eine Winkellampe zum Anstecken. Das Batteriefach ist leer.', m: 'taschenlampe', o: { an: 0 } },
  licht: { n: 'Taschenlampe', d: 'An die Jacke geklemmt. Das Licht reicht nie ganz bis in die Ecken.', m: 'taschenlampe' },
  radio: { n: 'Kofferradio', d: 'Kein Sender mehr auf der Skala. Es rauscht nur, wenn etwas in der Nähe ist.', m: 'radio' },
  brecheisen: { n: 'Brecheisen', d: 'Löst Bretter von Türen. Es liegt besser in der Hand, als mir lieb ist.', m: 'brecheisen', waffe: 1 },
  revolver: { n: 'Revolver', d: 'Lag im Tresor. Sechs Kammern, frisch geölt.', m: 'revolver', waffe: 1 },
  patronen: { n: 'Patronen', d: 'Kaliber passt zum Revolver.', m: 'patronen', zahl: 1 },
  verband: { n: 'Verband', d: 'Stillt Blutungen. Antippen zum Anlegen.', m: 'verband', zahl: 1 },
  rostschluessel: { n: 'Rostiger Schlüssel', d: 'Lag im kalten Wasser. Eingeritzt: ein Notenschlüssel.', m: 'rostschluessel' },
  messingschluessel: { n: 'Messingschlüssel', d: 'Roter Anhänger: DIREKTION.', m: 'messingschluessel' },
  stationsschluessel: { n: 'Stationsschlüssel', d: 'Blauer Anhänger: OBERER NORDFLUR.', m: 'stationsschluessel' },
  badschluessel: { n: 'Badehausschlüssel', d: 'Grüner Anhänger: BADEHAUS.', m: 'badschluessel' },
  anstaltsschluessel: { n: 'Anstaltsschlüssel', d: 'Schwer, ohne Anhänger. Er ist warm.', m: 'anstaltsschluessel' },
  sicherung: { n: 'Schraubsicherung', d: 'Porzellan, unbenutzt. Für den Kasten im Nordflur.', m: 'sicherung' },
  ventilrad: { n: 'Ventilrad', d: 'Rot lackiert. Passt auf einen Vierkant.', m: 'ventilrad' },
  kampfer: { n: 'Kampferlösung', d: 'Riecht scharf und kalt. Zutat für das Weckmittel.', m: 'kampfer', misch: 1 },
  quellsalz: { n: 'Quellsalz', d: 'Grünliche Kristalle vom Brunnen. Sie leuchten schwach.', m: 'quellsalz', misch: 1 },
  spritze: { n: 'Leere Spritze', d: 'Glas und Stahl, ausgekocht.', m: 'spritze', misch: 1 },
  weckspritze: { n: 'Weckspritze', d: 'Kampfer, Quellsalz, eine ruhige Hand. Es reicht für genau einen Menschen.', m: 'spritze', o: { voll: 1 } },
};
export const SCHRIFT = {
  brief_marlene: { n: 'Der Brief', t: 'Elias.\n\nZimmer 3, das Fenster nach Norden. Ich habe dich die Auffahrt hinuntergehen sehen, bis der Regen dich verschluckt hat.\n\nNur für den Sommer, hast du gesagt.\n\nHol mich bitte, bevor es wieder Oktober wird.\n\nMarlene' },
  brief1: { n: 'Ungeöffneter Brief, Mai 1961', brief: 1, t: 'An Herrn Elias Brandt\n(quer darüber gestempelt: ANNAHME VERWEIGERT)\n\nLieber Elias,\n\nhier ist es schöner, als ich dachte. Man badet, man liegt, man schweigt. Die anderen sagen, ich hätte Glück mit einem Bruder, der das alles bezahlt.\n\nKommst du am Sonntag?' },
  brief2: { n: 'Ungeöffneter Brief, Juni 1961', brief: 1, t: '(ANNAHME VERWEIGERT)\n\nLieber Elias,\n\nvielleicht ist der letzte Brief nicht angekommen. Es gibt einen Flügel im Musikzimmer. Ich darf darauf spielen, wenn ich vorher geschlafen habe.\n\nIch spiele immer das, was Mutter gesummt hat. Du weißt schon. Fünf Töne.\n\nIch habe am Sonntag am Fenster gesessen. Am Sonntag darauf auch.' },
  brief3: { n: 'Ungeöffneter Brief, August 1961', brief: 1, t: '(ANNAHME VERWEIGERT)\n\nElias,\n\nsie geben mir jetzt etwas, damit ich länger schlafe. Ich glaube, sie wissen, dass niemand kommt.\n\nDer Direktor hat mir das Papier gezeigt. Er hat den Daumen auf die Unterschrift gelegt und gesagt, das sei nicht wichtig.\n\nWessen Schrift war das?' },
  brief4: { n: 'Ungeöffneter Brief, September 1961', brief: 1, t: '(ANNAHME VERWEIGERT)\n\nE.,\n\nich habe aufgehört, am Fenster zu sitzen. Man sieht das Wasser von hier. Es redet, wenn alle anderen still sind.\n\nEs sagt, du hättest gewusst, was für ein Haus das ist.\n\nIch habe ihm nicht geglaubt.' },
  brief5: { n: 'Ungeöffneter Brief, ohne Datum', brief: 1, t: '(kein Stempel. Dieser wurde nie abgeschickt.)\n\nIch bin nicht böse.\n\nIch möchte nur, dass du es einmal liest. Alles. Bis zum Ende. Und dass du meinen Namen sagst und nicht „die Sache mit Marlene“.\n\nDann darfst du wieder gehen.' },
  gaestebuch: { n: 'Gästebuch, letzte Seite', t: '12. Oktober 1961\n\nDie Herrschaften reisen nicht mehr ab.\nSie werden verlegt.\n\nNach unten.\n\nDarunter, die Tinte noch feucht, eine neue Zeile. Es ist meine eigene Handschrift:\n\nElias Brandt. Oktober 1983. Ein Besuch.' },
  kurplan: { n: 'Kurplan, Zimmer 3', t: 'Patientin: Brandt, Marlene\nVerordnung: Dauerschlaf, 14. Tag\nBesuche seit Aufnahme: keine\n\nDosis erneut erhöht.\n\nSie spricht im Schlaf von der Quelle und summt immer dasselbe Lied. Die Spieluhr auf dem Nachttisch beruhigt sie.' },
  badearzt: { n: 'Brief des Badearztes', t: 'Das Quellwasser wird seit dem Frühjahr wärmer. Wer darin gebadet hat, schläft tiefer als vorher und träumt nicht mehr das Eigene.\n\nIch empfehle, den Betrieb auszusetzen. Man wird mir nicht folgen.\n\nDen Schlüssel zum Untergeschoss habe ich dorthin geworfen, wo ihn keiner sucht, solange Wasser im Becken steht.' },
  rezept: { n: 'Rezeptur „Weckmittel“', t: 'Nur im Notfall. Holt Dauerschläfer zurück.\n\n  1  Kampferlösung (Apotheke, oberes Fach)\n  2  Quellsalz, frisch vom Brunnen im Gewächshaus\n  3  sterile Spritze (Behandlungszimmer)\n\nMischen, sofort geben.\n\nWer länger als hundert Tage schläft, braucht jemanden, der ihn beim Namen ruft. Es muss der sein, auf den er gewartet hat.' },
  direktor: { n: 'Notiz des Direktors', t: 'Tresor am Empfang: neue Kombination.\n\nIch nehme den Tag, an dem niemand mehr abgereist ist. Tag, dann Monat. Den vergesse ich nie.\n\nDie Sicherung für den Nordflur liegt bei mir, damit die Station dunkel bleibt. Im Dunkeln schlafen sie besser.\n\nAngehörige haben seit Mai nicht mehr nachgefragt. Kein einziger. Man darf aus Schweigen eine Einwilligung lesen.' },
  noten: { n: 'Notenblatt', t: '„Wiegenlied für M.“\n\nFünf Töne, immer wieder. Die ersten drei sind noch zu lesen:\n\n   E   G   A   –   –\n\nDer Rest ist von Wasser verwischt. Wer es kennt, spielt es auf dem Flügel.' },
  dienst: { n: 'Dienstbuch der Nachtschwester', t: 'Zimmer 3 summt wieder. E, G, A, dann H, dann zurück zum E. Ich höre es schon, wenn ich allein bin.\n\nWir nähen ihnen Säcke über die Köpfe, damit sie nicht mehr zur Tür schauen. Seitdem horchen sie.\n\nDer Badehausschlüssel bleibt hier am Haken. Wer hinaufwill, muss an mir vorbei.\n\nSchwester Agnes ist seit dem Wannenbad nicht mehr trocken geworden.' },
  akte: { n: 'Aufnahmeantrag, 29. April 1961', t: 'Name: Brandt, Marlene, geb. 1942\nGrund: „Hört Dinge. Singt nachts. Der Familie nicht länger zuzumuten.“\nDauer: (gestrichen: für den Sommer)  unbefristet\nBesuch: nicht erwünscht\nPost: zurück an die Anstalt\n\nAntragsteller: E. Brandt, Bruder\n\nDie Unterschrift ist sauber und ohne Zögern.\n\nSie ist von mir.' },
  wartung: { n: 'Wartungsheft', t: 'Der Kessel brennt seit drei Tagen ohne Beschickung. Ich steige da nicht mehr hinunter.\n\nWenn der Dampf im Gang zum Abstieg steht, dann diese Reihenfolge:\n\nerst das MITTLERE Rad,\ndann das RECHTE,\nzuletzt das LINKE.\n\nWer es anders macht, den kocht das Haus.' },
  heizer: { n: 'Notiz des Heizers', t: 'Dritte Nacht ohne Schlaf. Ich habe nicht nachgelegt und der Druck steigt trotzdem.\n\nHäberle hat sich die Grubenlampe aufgesetzt und geht seine Runde. Er redet nicht mehr. Man sieht ihn von weitem, das ist das Gute daran.\n\nIm Schlafsaal nicht rennen. Sie hören alles.' },
  op: { n: 'OP-Protokoll', t: 'Der Direktor hat heute selbst getrunken. Mehr als alle Patienten zusammen.\n\nSeitdem heilt jede Wunde an ihm, solange er im Licht der Quelle steht. Weg vom Wasser blutet er wie jeder andere.\n\nSein Gesicht ist nicht mitgeheilt. Er sagt, er brauche es nicht. Von den Angehörigen habe ihn ohnehin nie einer angesehen.' },
  zelle: { n: 'In die Wand geritzt', t: 'SIE SEHEN NICHT\nSIE HÖREN\n\nLANGSAM\nLANGSAM\nLANGSAM' },
};
export const BRIEFE = Object.keys(SCHRIFT).filter(k => SCHRIFT[k].brief);
/** Vor dem ersten Bild */
export const VORSPANN = ['Oktober 1983. Auf der Fußmatte lag ein Brief ohne Marke.', 'Die Schrift kannte ich. Ich hatte sie zweiundzwanzig Jahre nicht gesehen.', 'Meine Schwester Marlene ist im Herbst 1961 gestorben. So habe ich es immer erzählt.', 'Das Sanatorium ist seit damals geschlossen. Die Haustür stand offen.'];
export const ENDEN = {
  wach: { t: 'Wach', z: ['„Elias“, sagt sie. „Du bist alt geworden.“', 'Ich sage ihren Namen. Dann noch einmal, damit es stimmt.', 'Die fünf Briefe trage ich unter dem Hemd die Treppe hinauf. Alle sind geöffnet.', 'Die Haustür steht offen. Es hat aufgehört zu regnen.', 'Hinter uns gehen im ganzen Haus die Uhren wieder an.'] },
  oktober: { t: 'Oktober', z: ['Sie schlägt die Augen auf und sieht mich lange an.', '„Sind Sie der neue Arzt?“', 'Ich könnte es ihr sagen. Es lagen Briefe im Haus, die ich nicht gelesen habe.', '„Ja“, sage ich.', 'Draußen beginnt wieder der Oktober.'] },
  schlaf: { t: 'Schlaf', z: ['Ich setze mich neben sie. Nur kurz.', 'Das Wasser ist wirklich warm.', 'Nur für den Sommer, denke ich.', 'Im Gästebuch oben trocknet die Tinte.'] },
};
/** Ort: Teil t im Raum (naechstes zu n), dazu Versatz off [x,Hoehe,z] im Teil. ohne t: n = Weltpunkt, h = Hoehe ueber Boden */
export const STELLEN = [
  // ---------------- Halle
  { id: 'brief', raum: 'halle', n: [0, 10.2], h: .02, liegt: 'papier', schrift: 'brief_marlene', gross: 1 },
  { id: 'haustuer', raum: 'halle', n: [0, 11.6], h: 1.1, r: 1.1, name: 'Haustür', tu: s => s.sag(s.weiss('boss') ? 'Offen. Kalte Luft. Aber nicht ohne sie. Nicht noch einmal.' : 'Der Riegel ist vorgelegt. Von innen. Ich war es nicht.') },
  { id: 'taschenlampe', raum: 'halle', t: 'tresen', off: [-.95, 1.135, .02], liegt: 'taschenlampe', lo: { an: 0 }, gib: 'taschenlampe', nach: s => s.zuenden() },
  { id: 'gaestebuch', raum: 'halle', t: 'tresen', off: [.25, 1.135, .05], liegt: 'heft', schrift: 'gaestebuch' },
  { id: 'klingel', raum: 'halle', t: 'klingel', off: [0, .05, 0], name: 'Klingel', tu: s => { s.ton.klingel(); s.sag(s.zaehl('klingel') > 2 ? 'Oben hat etwas geantwortet.' : 'Der Ton steht lange im Raum. Niemand kommt.'); } },
  { id: 'schluesselbrett', raum: 'halle', t: 'schluesselbrett', off: [0, .3, .1], name: 'Schlüsselbrett', tu: s => s.sag('Alle Haken leer. Nur bei Nummer 3 hängt eine Haarspange. Rot. Ich habe sie ihr geschenkt.') },
  { id: 'tresor', raum: 'halle', t: 'tresor', off: [0, .5, .35], name: 'Tresor', wenn: s => !s.weiss('tresor'), tu: s => s.zahlenschloss('Tresor', '1210', () => { s.merk('tresor'); s.ton.schloss(); s.gib('revolver'); s.gib('patronen', 6); s.sag('Ein Revolver, sechs Patronen. Und eine Mappe mit Rechnungen, alle bezahlt. Von mir.'); }) },
  { id: 'telefon', raum: 'halle', t: 'telefon', off: [0, .08, 0], name: 'Telefon', tu: s => { s.ton.rauschen(); s.sag('Tote Leitung. Dann atmet jemand ein, als wollte er etwas sagen.'); } },
  { id: 'verband1', raum: 'halle', t: 'kommode', n: [5.6, 2.5], off: [.25, .9, .05], liegt: 'verband', gib: 'verband' },
  // ---------------- Westflügel EG
  { id: 'uhr1', raum: 'speise', t: 'standuhr', off: [0, 1.4, .3], name: 'Standuhr', tu: s => s.sag('Zwanzig vor vier. Alle Uhren im Haus stehen auf 3:40.') },
  { id: 'tafel', raum: 'speise', t: 'tisch', off: [1.6, .85, .2], name: 'Gedeckte Tafel', tu: s => s.sag('Zwölf Gedecke für Angehörige. Auf einem Kärtchen steht mein Name. Der Teller davor ist sauber.') },
  { id: 'brief1', raum: 'speise', t: 'tisch', off: [-1.5, .80, .22], liegt: 'umschlag', schrift: 'brief1' },
  { id: 'verband2', raum: 'kueche', t: 'hackblock', off: [.1, .87, .1], liegt: 'verband', gib: 'verband' },
  { id: 'herd', raum: 'kueche', t: 'herd', off: [0, .9, .4], name: 'Herd', tu: s => s.sag('Noch warm. Hier hat heute jemand gekocht. Für sehr viele.') },
  { id: 'brecheisen', raum: 'vorrat', t: 'kiste', n: [-7.9, 2.3], off: [0, .46, 0], liegt: 'brecheisen', gib: 'brecheisen', nach: s => { s.waffe('brecheisen'); s.wecke('speise1'); s.ton.schlag(.5); s.sag(s.hat('radio') ? 'Schwer genug für die Bretter am Nordflur. Das Radio beginnt zu rauschen.' : 'Schwer genug für die Bretter am Nordflur. Aus dem Speisesaal kommt ein Schlurfen.'); } },
  { id: 'radio', raum: 'vorrat', t: 'regal', n: [-6.5, -.4], off: [-.42, 1.02, .08], liegt: 'radio', gib: 'radio', nach: s => { s.ton.funkstoss(); s.sag('Ein Kofferradio. Es rauscht kurz, obwohl der Schalter auf Aus steht.'); } },
  { id: 'verband3', raum: 'vorrat', t: 'regal', n: [-6.5, -.4], off: [0, 1.02, .1], liegt: 'verband', gib: 'verband' },
  // ---------------- Ostflügel EG
  { id: 'batterien', raum: 'lese', t: 'tisch', off: [.35, .77, .2], liegt: 'batterien', gib: 'batterien', nach: s => s.zuenden() },
  { id: 'globus', raum: 'lese', t: 'globus', off: [0, .8, 0], name: 'Globus', tu: s => s.sag('Jemand hat dieses Tal mit dem Daumennagel weggekratzt.') },
  { id: 'kamin', raum: 'lese', t: 'kamin', off: [0, .6, .5], name: 'Kamin', tu: s => s.sag('Im Feuer liegen Koffergriffe. Dutzende. Auf einem Schild steht noch BRANDT.') },
  { id: 'noten', raum: 'musik', t: 'notenstaender', n: [8.9, -5.7], off: [0, 1.12, .06], liegt: 'papier', schrift: 'noten' },
  { id: 'fluegel', raum: 'musik', t: 'fluegel', off: [0, .75, .95], name: 'Flügel', tu: s => s.klavier(['E', 'G', 'A', 'H', 'E'], () => { if (s.weiss('fluegel')) return; s.merk('fluegel'); s.ton.schloss(); s.gib('messingschluessel'); s.sag('Unter dem Notenpult springt ein Fach auf. Darin: der Schlüssel zur Direktion.'); }) },
  { id: 'grammophon', raum: 'musik', t: 'grammophon', off: [0, .2, 0], name: 'Grammophon', tu: s => { s.ton.walzer(); s.sag('Die Platte läuft noch einmal an.'); } },
  { id: 'patronen1', raum: 'musik', t: 'kommode', off: [.3, .9, 0], liegt: 'patronen', gib: 'patronen', zahl: 4 },
  { id: 'brief2', raum: 'musik', t: 'kommode', off: [-.28, .9, .04], liegt: 'umschlag', schrift: 'brief2' },
  // ---------------- Nordflur
  { id: 'sicherungskasten', raum: 'nordflur', t: 'sicherungskasten', off: [0, .35, .2], name: 'Sicherungskasten', tu: s => { if (s.weiss('strom')) return s.sag('Der Kasten summt. Der Strom steht.'); if (!s.hat('sicherung')) return s.sag('Der Hauptkreis „OBERGESCHOSS“ ist tot. Eine Schraubsicherung fehlt.'); s.nimm('sicherung'); s.merk('strom'); s.strom(true); s.sag('Über mir springen die Lampen an. Und eine Eisentür entriegelt sich.'); } },
  { id: 'rezept', raum: 'apotheke', t: 'tisch', off: [.15, .775, .12], liegt: 'papier', schrift: 'rezept' },
  { id: 'kampfer', raum: 'apotheke', t: 'apothekerschrank', n: [.3, -6], off: [.55, 1.19, .24], liegt: 'kampfer', gib: 'kampfer' },
  { id: 'verband4', raum: 'apotheke', t: 'apothekerschrank', n: [3, -3.2], off: [-.5, 1.19, .24], liegt: 'verband', gib: 'verband' },
  { id: 'wanne', raum: 'baeder', t: 'wanne', n: [-11.9, -8.3], off: [0, .55, 0], r: 1.35, name: 'Volle Wanne', wenn: s => !s.weiss('wanne'), tu: s => { s.merk('wanne'); s.ton.wasser(); s.gib('rostschluessel'); s.blitz(); s.sag('Eiskaltes Wasser. Am Grund ein Schlüssel. Und Finger, die ihn nicht loslassen wollen.'); s.wecke('nord1'); } },
  { id: 'badspiegel', raum: 'baeder', t: 'spiegel', n: [-7.6, -11.3], off: [0, .3, .1], name: 'Spiegel', tu: s => s.sag('Ich sehe müde aus. Der Mann im Spiegel sieht aus, als hätte er es gewusst.') },
  { id: 'verband5', raum: 'baeder', t: 'regal', off: [.3, 1.02, .1], liegt: 'verband', gib: 'verband' },
  // ---------------- Direktion
  { id: 'dnotiz', raum: 'direktion', t: 'schreibtisch', off: [-.1, .79, -.1], liegt: 'papier', schrift: 'direktor' },
  { id: 'sicherung', raum: 'direktion', t: 'schreibtisch', off: [-.62, .785, .12], liegt: 'sicherung', gib: 'sicherung' },
  { id: 'stationsschluessel', raum: 'direktion', t: 'aktenschrank', n: [3, -20], off: [0, 1.36, .05], liegt: 'stationsschluessel', gib: 'stationsschluessel', nach: s => s.wecke('halle1') },
  { id: 'badearzt', raum: 'direktion', t: 'kamin', off: [-.45, 1.24, .14], liegt: 'papier', schrift: 'badearzt' },
  // ---------------- Obergeschoss
  { id: 'fernseher', raum: 'station', t: 'fernseher', off: [0, .2, .3], name: 'Fernseher', wenn: s => s.weiss('strom'), tu: s => { s.ton.funkstoss(); s.sag(s.zaehl('fernseher') > 1 ? 'Für einen Moment sehe ich im Schnee einen Flur. Diesen Flur. Und jemanden, der hinter mir steht.' : 'Nur Schnee. Der Stecker liegt auf dem Boden, neben der Dose.'); } },
  { id: 'spieluhr', raum: 'zimmer3', t: 'spieluhr', off: [0, .12, 0], name: 'Spieluhr', tu: s => { s.melodie(['E', 'G', 'A', 'H', 'E']); s.merk('melodie'); s.sag('Fünf Töne: E – G – A – H – E. Marlenes Lied.'); } },
  { id: 'kurplan', raum: 'zimmer3', t: 'schreibtisch', off: [0, .79, 0], liegt: 'papier', schrift: 'kurplan' },
  { id: 'bett3', raum: 'zimmer3', t: 'bett', off: [.0, .6, .3], name: 'Marlenes Bett', tu: s => s.sag('Das Laken ist noch warm. In den Bettpfosten sind Striche geritzt, einer für jeden Sonntag. Ich höre bei tausend auf zu zählen.') },
  { id: 'brief3', raum: 'zimmer3', t: 'nachttisch', off: [-.06, .625, .12], liegt: 'umschlag', schrift: 'brief3' },
  { id: 'patronen2', raum: 'zimmer1', t: 'nachttisch', off: [.05, .625, .1], liegt: 'patronen', gib: 'patronen', zahl: 3 },
  { id: 'verband6', raum: 'zimmer2', t: 'nachttisch', off: [0, .625, .05], liegt: 'verband', gib: 'verband' },
  { id: 'dienst', raum: 'schwestern', t: 'schreibtisch', off: [.05, .79, .05], liegt: 'heft', schrift: 'dienst' },
  { id: 'badschluessel', raum: 'schwestern', t: 'aktenschrank', off: [0, 1.36, .05], liegt: 'badschluessel', gib: 'badschluessel' },
  { id: 'patronen3', raum: 'oberflur', t: 'bank', off: [.3, .47, .0], liegt: 'patronen', gib: 'patronen', zahl: 3 },
  { id: 'verband7', raum: 'waschraum', t: 'regal', off: [-.3, 1.02, .1], liegt: 'verband', gib: 'verband' },
  { id: 'akte', raum: 'archiv', t: 'schreibtisch', off: [0, .79, 0], liegt: 'heft', schrift: 'akte' },
  { id: 'patronen4', raum: 'archiv', t: 'regal', n: [1.4, -20.8], off: [0, 1.02, .1], liegt: 'patronen', gib: 'patronen', zahl: 4 },
  { id: 'spritze', raum: 'behandlung', t: 'tisch', off: [-.2, .765, 0], liegt: 'spritze', gib: 'spritze' },
  { id: 'zelle', raum: 'zelle2', n: [13.7, 10.6], h: 1.4, r: 1.5, name: 'Kratzer in der Wand', schrift: 'zelle' },
  { id: 'patronen5', raum: 'zelle1', n: [7, 11.4], h: .01, liegt: 'patronen', gib: 'patronen', zahl: 4 },
  // ---------------- Badehaus
  { id: 'umkleideventil', raum: 'vorraum', t: 'ventil', off: [0, 0, .2], r: 1.2, name: 'Ablassventil', tu: s => { if (s.weiss('becken')) return s.sag('Offen bis zum Anschlag.'); if (!s.hat('ventilrad')) return s.sag('„BECKEN ABLASS“. Das Handrad fehlt, nur der Vierkant steckt noch.'); s.nimm('ventilrad'); s.ton.ventil(); s.beckenLeer(); s.sag('In den Wänden gurgelt es. Nebenan sinkt das Wasser.'); } },
  { id: 'ventilrad', raum: 'gewaechs', t: 'tisch', off: [-.05, .77, .1], liegt: 'ventilrad', gib: 'ventilrad' },
  { id: 'quellsalz', raum: 'gewaechs', t: 'brunnen', off: [0, .62, .95], r: 1.4, liegt: 'quellsalz', gib: 'quellsalz' },
  { id: 'verband8', raum: 'gewaechs', t: 'gartenbank', off: [.4, .47, .05], liegt: 'verband', gib: 'verband' },
  { id: 'brief4', raum: 'gewaechs', t: 'gartenbank', off: [-.35, .47, .04], liegt: 'umschlag', schrift: 'brief4' },
  { id: 'leiter_ab', raum: 'schwimm', n: [2.88, 11.15], h: .1, r: .9, name: 'Leiter hinab', wenn: s => s.unten() === false, tu: s => { if (!s.weiss('becken')) return s.sag('Schwarzes Wasser. Ganz unten blinkt etwas. Da steige ich nicht hinein.'); s.leiter(2.88, 10.1, -1.3, 180); } },
  { id: 'leiter_auf', raum: 'schwimm', n: [2.88, 10.6], h: -1.2, r: .9, name: 'Leiter hinauf', wenn: s => s.unten() === true, tu: s => s.leiter(2.88, 11.45, 0, 0) },
  { id: 'anstaltsschluessel', raum: 'schwimm', n: [-2.8, 6.0], h: -1.28, liegt: 'anstaltsschluessel', gib: 'anstaltsschluessel', wenn: s => s.weiss('becken'), nach: s => { s.wecke('schwester'); s.strom('aus', 2.2); s.ton.schrei(.7); s.kippe(); s.sag('Eine Sirene. Die Kacheln werden weich. Am Beckenrand tropft jemand.'); } },
  { id: 'patronen6', raum: 'vorraum', t: 'bank', off: [.2, .47, 0], liegt: 'patronen', gib: 'patronen', zahl: 4 },
  // ---------------- Anstalt
  { id: 'wartung', raum: 'heizung', t: 'tisch', off: [.1, .77, .05], liegt: 'heft', schrift: 'wartung' },
  ...[['links', -5.2], ['mitte', -4.4], ['rechts', -3.6]].map(([k, z], i) => ({ id: 'rad_' + k, raum: 'heizung', t: 'ventil', n: [-3.2, z], off: [0, 0, .22], r: .55, name: ['Linkes Rad', 'Mittleres Rad', 'Rechtes Rad'][i], wenn: s => !s.weiss('dampf'), tu: s => s.rad(k) })),
  { id: 'heizer', raum: 'heizung', t: 'kiste', off: [0, .47, 0], liegt: 'papier', schrift: 'heizer' },
  { id: 'patronen7', raum: 'heizung', n: [-10.9, -5.4], h: .01, liegt: 'patronen', gib: 'patronen', zahl: 5 },
  { id: 'op', raum: 'op', t: 'tisch', off: [.15, .765, 0], liegt: 'papier', schrift: 'op' },
  { id: 'patronen8', raum: 'op', t: 'regal', off: [.2, 1.02, .1], liegt: 'patronen', gib: 'patronen', zahl: 6 },
  { id: 'verband9', raum: 'op', t: 'spuele', off: [.35, .9, .1], liegt: 'verband', gib: 'verband' },
  { id: 'verband10', raum: 'schlaf', t: 'tisch', off: [.3, .77, 0], liegt: 'verband', gib: 'verband' },
  { id: 'brief5', raum: 'schlaf', t: 'tisch', off: [-.3, .77, .06], liegt: 'umschlag', schrift: 'brief5' },
  { id: 'verband11', raum: 'abstieg', n: [-22.6, -7.2], h: .01, liegt: 'verband', gib: 'verband', zahl: 2 },
  { id: 'marlene', raum: 'quelle', t: 'liege', off: [0, .8, 0], r: 1.6, name: 'Marlene', tu: s => s.marlene() },
];
/** Gegner. da: von Anfang an; sonst erst nach s.wecke(id) */
export const GEGNER = [
  { id: 'speise1', art: 'schlaefer', raum: 'speise', x: -8.6, z: 9.4, d: 90 },
  { id: 'nord1', art: 'schlaefer', raum: 'nordflur', x: -4.4, z: -11.6, d: 0 },
  { id: 'halle1', art: 'schlaefer', raum: 'halle', x: -3.4, z: 7.4, d: 0 },
  { id: 'lese1', art: 'schlaefer', raum: 'lese', x: 12.9, z: 7.3, d: 200, wenn: s => s.hat('brecheisen') },
  { id: 'station1', art: 'schlaefer', raum: 'station', x: -14.8, z: 6.0, d: 90, wenn: s => s.hat('brecheisen') },
  { id: 'zimmer2a', art: 'schlaefer', raum: 'zimmer2', x: -13.8, z: 10.6, d: 180, da: 1 },
  { id: 'iso', art: 'waerter', raum: 'isolier', x: 14.6, z: 7.4, d: -90, da: 1, runde: [[14.6, 7.4], [7.6, 6.9]] },
  { id: 'ober1', art: 'schlaefer', raum: 'oberflur', x: -4.3, z: -8.2, d: 0, da: 1 },
  { id: 'ober2', art: 'schlaefer', raum: 'waschraum', x: -11.2, z: -9.2, d: 45, da: 1 },
  { id: 'archiv1', art: 'schlaefer', raum: 'archiv', x: -1.6, z: -18.6, d: 0, da: 1 },
  { id: 'schwester', art: 'schwester', raum: 'schwimm', x: -6.6, z: 11.6, d: 135 },
  { id: 'heiz1', art: 'waerter', raum: 'heizung', x: -7.0, z: -4.6, d: 90, da: 1, runde: [[-6.6, -4.6], [-10.4, -3.6]] },
  { id: 'gang1', art: 'schlaefer', raum: 'kellergang', x: -9.8, z: -8.2, d: 90, da: 1 },
  ...[[-8.9, -19.6], [-6.1, -17.6], [-8.9, -13.4], [-6.0, -12.4]].map(([x, z], i) => ({ id: 'saal' + i, art: 'schlaefer', raum: 'schlaf', x, z, d: i * 90, da: 1, doest: 1 })),
  { id: 'op1', art: 'waerter', raum: 'op', x: 2.6, z: -16.6, d: -90, da: 1 },
  ...[['ander1', 'schlaefer', 'vorraum', 1.6, -5.0], ['ander2', 'waerter', 'nordflur', 0, -9.4], ['ander3', 'schlaefer', 'halle', 3.4, 5.2], ['ander4', 'schlaefer', 'halle', -4.2, 3.0]].map(([id, art, raum, x, z]) => ({ id, art, raum, x, z, d: 180, wenn: s => s.weiss('anders') && !s.weiss('boss') })),
  { id: 'direktor', art: 'direktor', raum: 'quelle', x: -37.2, z: -7.9, d: 90 },
  { id: 'q1', art: 'schlaefer', raum: 'quelle', x: -38.6, z: -14.4, d: 45 }, { id: 'q2', art: 'schlaefer', raum: 'quelle', x: -38.6, z: -1.4, d: 135 },
];
export const HERKUNFT = [
  'Schleichen, Hinken und die Gangarten der Gegner stammen aus dem Datensatz 100STYLE von Ian Mason, Sebastian Starke und Taku Komura, Lizenz CC BY 4.0 (creativecommons.org/licenses/by/4.0), hier auf andere Körper übertragen und gekürzt.',
  'Gehen, Laufen und einzelne Handlungen: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), gefördert durch NSF EIA-0196217.',
  'Oberflächen und Möbel nach Scans von Poly Haven (CC0). Körper und Kleidung aus MakeHuman und seiner Gemeinschaft (CC0).',
  'Darstellung mit three.js (MIT-Lizenz).',
];
export const SCHLOESSER = {
  nie: { t: 'Verriegelt.' }, bretter: { mit: 'brecheisen', t: 'Mit Brettern vernagelt. Von dieser Seite. Mit bloßen Händen ist da nichts zu machen.', auf: 'Die Bretter brechen heraus.', ton: 'bretter' },
  dunkel: { t: 'Dahinter ist es stockfinster. Ohne Licht gehe ich da nicht hinein.', prf: s => s.hat('licht'), still: 1 },
  riegel: { t: 'Von der anderen Seite verriegelt.', auf: 'Der Riegel gibt nach. Der Weg zum Nordflur ist jetzt frei.', prf: (s, t, raum) => raum === 'treppenhaus', ton: 'schloss' },
  strom: { t: 'Elektrisch verriegelt. Kein Strom.', prf: s => s.weiss('strom'), still: 1 }, dampf: { t: 'Kochender Dampf schlägt aus den Ritzen. So komme ich nicht durch.', prf: s => s.weiss('dampf'), still: 1 },
  ...Object.fromEntries([['rostschluessel', 'Verschlossen. Über dem Schloss ein eingeritzter Notenschlüssel.'], ['messingschluessel', 'Verschlossen. Ein Messingschild: DIREKTION.'], ['stationsschluessel', 'Verschlossen. Blaue Farbe am Schlüsselloch.'], ['badschluessel', 'Verschlossen. Es riecht nach Chlor.'], ['anstaltsschluessel', 'Eine schwere Eisentür ohne Schild. Verschlossen.']].map(([k, t]) => [k, { mit: k, t, auf: 'Der Schlüssel passt.', ton: 'schloss' }])),
};
/** Was als Naechstes ansteht, fuer die Notizen im Tagebuch */
export const ZIELE = [
  [s => s.weiss('ende'), ''], [s => s.weiss('boss'), 'Marlene wecken.'], [s => s.war('quelle'), 'Der Direktor steht im Licht der Quelle. Vom Wasser weglocken.'], [s => s.weiss('dampf'), 'Der Abstieg am Ende des Kellergangs ist frei.'], [s => s.war('kellergang'), 'Dampf versperrt den Abstieg. Der Heizungsraum muss etwas damit zu tun haben.'], [s => s.hat('anstaltsschluessel'), 'Das Haus hat sich verändert. Ganz unten im Treppenhaus ist eine Eisentür.'], [s => s.weiss('becken'), 'Das Becken ist leer. Am Grund liegt etwas.'], [s => s.hat('ventilrad'), 'Das Rad passt auf das Ventil in der Umkleide.'], [s => s.war('schwimm'), 'Das Wasser muss aus dem Becken. In der Umkleide ist ein Ventil.'], [s => s.hat('badschluessel') && s.hat('stationsschluessel'), 'Über den oberen Nordflur ins Treppenhaus und hinauf zum Badehaus.'], [s => s.hat('stationsschluessel'), 'Oben sind jetzt mehr Türen offen. Die Nachtschwester hatte einen Schlüssel.'], [s => s.hat('messingschluessel'), 'Die Direktion liegt am Ende des Nordflurs.'], [s => s.war('musik'), 'Eine Melodie für den Flügel. Marlene kannte so ein Lied.'], [s => s.hat('rostschluessel'), 'Ein Notenschlüssel im Rost. Der Musiksalon liegt hinter dem Lesesaal.'], [s => s.war('nordflur'), 'Den Nordflur absuchen. In der Bäderabteilung tropft es.'], [s => s.hat('brecheisen'), 'Die Bretter am Nordflur aufbrechen.'], [s => s.hat('licht'), 'Mit Licht traue ich mich in die Vorratskammer hinter der Küche.'], [s => s.hat('taschenlampe'), 'Die Taschenlampe braucht Batterien. Vielleicht im Lesesaal.'], [s => s.hat('batterien'), 'Zwei Batterien. Auf dem Tresen in der Halle lag eine Taschenlampe.'], [() => true, 'Marlene ist in Zimmer 3. Zuerst brauche ich Licht.'],
];
/** Weltort einer Stelle samt Drehung: am naechsten passenden Teil, wandert also mit, wenn der Editor es verschiebt */
export function ortVon(haus, S) { const r = haus.raeume[S.raum], { cos, sin, hypot, PI } = Math; if (!r) return null; if (!S.t) return [S.n[0], r.y + (S.h || 0), S.n[1], 0]; let b = null, bd = 1e9; for (const t of r.teile) if (t.t === S.t && !t.weg) { const d = S.n ? hypot((t.x || 0) - S.n[0], (t.z || 0) - S.n[1]) : 0; if (d < bd) { bd = d; b = t; } } if (!b) return S.n ? [S.n[0], r.y + .06, S.n[1], 0] : [(r.x0 + r.x1) / 2, r.y + .06, (r.z0 + r.z1) / 2, 0]; /* Moebel im Editor geloescht: das Ding liegt am Boden */ const a = (b.r || 0) * PI / 180, k = typeof b.s === 'number' ? b.s : 1, [x, y, z] = (S.off || [0, 1, 0]).map(v => v * k); return [(b.x || 0) + x * cos(a) + z * sin(a), r.y + (b.y || 0) + y, (b.z || 0) - x * sin(a) + z * cos(a), a]; }
