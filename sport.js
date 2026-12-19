/* Jahresplaner: Sport-Reiter. Übungen (mit Tags für Rücken-Ausschlüsse und Posen der Strichfigur)
   und der Plan-Generator. Klassisches Script (window.JPSport), in Node testbar (tests/sport.test.js).
   Die App ersetzt keine ärztliche Beratung; die Ausschlüsse sind vorsichtige Faustregeln. */
(function (g) {
  'use strict';
  const TAGS = ['jump', 'twist-load', 'flexion-load', 'prone-extension', 'spine-load', 'neck-load', 'overhead-load', 'nerve-stretch'];

  // ---------- Strichfigur: 11 Gelenke (Kopf, Hals, Hüfte, Ellbogen/Hand L+R, Knie/Fuß L+R), Feld 0..100, Boden y=92 ----------
  const J = ['h', 'n', 'p', 'eL', 'hL', 'eR', 'hR', 'kL', 'fL', 'kR', 'fR'];
  const base = {
    st: { h: [50, 12], n: [50, 22], p: [50, 50], eL: [45, 35], hL: [44, 48], eR: [55, 35], hR: [56, 48], kL: [48, 70], fL: [47, 92], kR: [52, 70], fR: [53, 92] },
    q: { h: [24, 50], n: [32, 56], p: [66, 56], eL: [32, 73], hL: [32, 90], eR: [33, 73], hR: [33, 90], kL: [66, 90], fL: [84, 90], kR: [67, 90], fR: [85, 90] },
    su: { h: [12, 86], n: [22, 86], p: [54, 86], eL: [30, 88], hL: [40, 90], eR: [31, 88], hR: [41, 90], kL: [70, 70], fL: [82, 90], kR: [71, 70], fR: [83, 90] },
    pr: { h: [14, 84], n: [24, 87], p: [55, 88], eL: [14, 89], hL: [4, 89], eR: [15, 89], hR: [5, 89], kL: [73, 89], fL: [92, 89], kR: [74, 89], fR: [93, 89] },
    pl: { h: [18, 62], n: [26, 66], p: [56, 72], eL: [26, 88], hL: [38, 88], eR: [27, 88], hR: [39, 88], kL: [73, 78], fL: [90, 86], kR: [74, 78], fR: [91, 86] },
    pu: { h: [18, 56], n: [26, 60], p: [56, 68], eL: [26, 75], hL: [26, 90], eR: [27, 75], hR: [27, 90], kL: [73, 76], fL: [90, 86], kR: [74, 76], fR: [91, 86] },
    kn: { h: [50, 32], n: [50, 42], p: [52, 66], eL: [45, 52], hL: [44, 64], eR: [55, 52], hR: [56, 64], kL: [50, 90], fL: [72, 90], kR: [54, 90], fR: [76, 90] },
  };
  const P = (b, o = {}) => J.flatMap((k) => o[k] || base[b][k]);
  const armsUp = { eL: [44, 14], hL: [42, 4], eR: [56, 14], hR: [58, 4] };
  const armsSide = { eL: [36, 24], hL: [24, 24], eR: [64, 24], hR: [76, 24] };
  const squat = { h: [46, 30], n: [47, 40], p: [56, 64], eL: [38, 44], hL: [28, 46], eR: [40, 45], hR: [30, 47], kL: [40, 72], fL: [46, 92], kR: [42, 72], fR: [50, 92] };

  const E = (id, name, goal, lvl, mode, std, sides, tips, tags, poses) => ({ id, name, goal, lvl, mode, std, sides, tips, tags, poses });
  const EX = [
    // Aufwärmen / Mobilisation
    E('katze_kuh', 'Katze-Kuh', 'mob', 1, 'zeit', 45, false, ['Im Vierfüßlerstand den Rücken langsam rund machen und dann sanft durchhängen lassen.', 'Ruhig atmen, nur so weit, wie es angenehm ist.'], [],
      [P('q', { n: [33, 50], p: [65, 50], h: [26, 58] }), P('q', { n: [33, 60], p: [65, 60], h: [24, 46] })]),
    E('armkreisen', 'Armkreisen', 'mob', 1, 'zeit', 40, false, ['Arme locker seitlich kreisen, erst klein, dann größer.', 'Schultern bleiben unten, Bauch leicht fest.'], [],
      [P('st', armsSide), P('st', armsUp), P('st', { eL: [40, 34], hL: [36, 44], eR: [60, 34], hR: [64, 44] })]),
    E('hueftkreisen', 'Hüftkreisen', 'mob', 1, 'zeit', 40, false, ['Hände an die Hüfte, Becken langsam im Kreis bewegen.', 'Oberkörper bleibt ruhig.'], [],
      [P('st', { p: [46, 50], eL: [40, 40], hL: [44, 50], eR: [58, 40], hR: [54, 50] }), P('st', { p: [54, 50], eL: [42, 40], hL: [46, 50], eR: [60, 40], hR: [56, 50] })]),
    E('marsch', 'Marschieren auf der Stelle', 'mob', 1, 'zeit', 60, false, ['Knie abwechselnd anheben, Arme schwingen mit.', 'Locker atmen, Tempo langsam steigern.'], [],
      [P('st', { kL: [40, 58], fL: [44, 76], eR: [58, 36], hR: [62, 28] }), P('st', { kR: [60, 58], fR: [56, 76], eL: [42, 36], hL: [38, 28] })]),
    E('thorax_rot', 'Brustwirbel-Rotation', 'mob', 1, 'zeit', 40, true, ['Im Vierfüßlerstand eine Hand an den Hinterkopf, Ellbogen langsam Richtung Decke drehen.', 'Becken bleibt still, nur der obere Rücken dreht.'], [],
      [P('q', { eR: [26, 66], hR: [24, 52] }), P('q', { eR: [36, 40], hR: [26, 48] })]),
    // Abkühlen / Dehnen
    E('kindhaltung', 'Kindhaltung', 'stretch', 1, 'zeit', 40, false, ['Auf die Fersen setzen, Arme lang nach vorne, Stirn Richtung Boden.', 'Tief in den unteren Rücken atmen.'], [],
      [P('q', { p: [70, 76], n: [36, 80], h: [26, 84], eL: [20, 88], hL: [8, 90], eR: [21, 88], hR: [9, 90], kL: [62, 90], fL: [82, 90] }), P('q', { p: [72, 78], n: [36, 82], h: [26, 86], eL: [20, 89], hL: [7, 90], eR: [21, 89], hR: [8, 90], kL: [62, 90], fL: [82, 90] })]),
    E('hueftbeuger', 'Hüftbeuger-Dehnung', 'stretch', 1, 'zeit', 30, true, ['Kniestand im Ausfallschritt, Becken langsam nach vorne schieben.', 'Oberkörper aufrecht, kein Hohlkreuz.'], [],
      [P('kn', { kL: [36, 76], fL: [36, 92], p: [52, 62] }), P('kn', { kL: [32, 76], fL: [32, 92], p: [48, 62], n: [47, 38], h: [47, 28] })]),
    E('brust_dehnung', 'Brust-Dehnung', 'stretch', 1, 'zeit', 30, false, ['Hände hinter dem Rücken verschränken, Brust öffnen.', 'Schultern sinken nach hinten unten.'], [],
      [P('st', { eL: [44, 38], hL: [48, 54], eR: [56, 38], hR: [52, 54] }), P('st', { eL: [46, 38], hL: [52, 58], eR: [58, 38], hR: [54, 58], n: [51, 22], h: [52, 12] })]),
    E('beinrueckseite', 'Beinrückseite liegend', 'stretch', 1, 'zeit', 30, true, ['Auf dem Rücken ein Bein mit beiden Händen in der Kniekehle halten und langsam strecken.', 'Kopf und Rücken bleiben am Boden.'], ['nerve-stretch'],
      [P('su', { kR: [62, 60], fR: [70, 44], eR: [40, 72], hR: [58, 62] }), P('su', { kR: [60, 52], fR: [64, 30], eR: [40, 70], hR: [58, 54] })]),
    // Rücken
    E('bird_dog', 'Bird Dog (Vierfüßler, Arm und Bein strecken)', 'R', 1, 'wdh', 8, true, ['Gegengleich Arm und Bein lang machen, Rücken bleibt gerade wie ein Tisch.', 'Kurz halten, langsam zurück.', 'Schmerz? Übung abbrechen.'], [],
      [P('q'), P('q', { eR: [20, 56], hR: [8, 54], kL: [82, 58], fL: [98, 56] })]),
    E('dead_bug', 'Dead Bug', 'R', 1, 'wdh', 8, true, ['Rückenlage, Arme Richtung Decke, Beine im rechten Winkel.', 'Gegengleich Arm und Bein absenken, unterer Rücken bleibt am Boden.'], [],
      [P('su', { eL: [24, 70], hL: [24, 58], eR: [25, 70], hR: [25, 58], kL: [54, 66], fL: [70, 66], kR: [55, 66], fR: [71, 66] }), P('su', { eL: [16, 80], hL: [6, 84], eR: [25, 70], hR: [25, 58], kL: [54, 66], fL: [70, 66], kR: [72, 80], fR: [90, 86] })]),
    E('seitstuetz', 'Seitstütz', 'R', 2, 'zeit', 20, true, ['Auf den Unterarm stützen, Körper in einer Linie, Knie dürfen am Boden bleiben.', 'Ruhig atmen, nicht durchhängen.', 'Schmerz? Übung abbrechen.'], [],
      [P('pl', { p: [56, 76], h: [18, 60] }), P('pl', { p: [56, 70], h: [18, 58] })]),
    E('beckenheben', 'Beckenheben', 'R', 1, 'wdh', 12, false, ['Rückenlage, Füße aufgestellt, Becken langsam anheben.', 'Po anspannen, oben kurz halten, nicht ins Hohlkreuz.'], [],
      [P('su'), P('su', { p: [56, 70], kL: [72, 64], kR: [73, 64] })]),
    E('einbein_bruecke', 'Beckenheben einbeinig', 'R', 2, 'wdh', 8, true, ['Wie Beckenheben, ein Bein bleibt gestreckt in der Luft.', 'Becken bleibt gerade, nicht kippen.'], [],
      [P('su', { kR: [70, 76], fR: [88, 72] }), P('su', { p: [56, 70], kL: [72, 64], kR: [74, 66], fR: [92, 60] })]),
    E('wandengel', 'Wandengel', 'R', 1, 'wdh', 10, false, ['Mit dem Rücken an die Wand, Arme wie ein U an der Wand.', 'Arme langsam nach oben schieben und zurück, Rücken bleibt an der Wand.'], [],
      [P('st', { eL: [38, 24], hL: [38, 12], eR: [62, 24], hR: [62, 12] }), P('st', { eL: [42, 12], hL: [44, 2], eR: [58, 12], hR: [56, 2] })]),
    E('ytw', 'Y-T-W in Bauchlage', 'R', 2, 'wdh', 6, false, ['Bauchlage, Arme nacheinander als Y, T und W leicht anheben.', 'Stirn bleibt nah am Boden, Schulterblätter zusammen.'], ['prone-extension'],
      [P('pr'), P('pr', { eL: [16, 82], hL: [6, 78], eR: [17, 82], hR: [7, 78] })]),
    E('superman', 'Superman', 'R', 1, 'wdh', 10, false, ['Bauchlage, Arme und Beine gleichzeitig leicht anheben.', 'Blick zum Boden, kurz halten.'], ['prone-extension'],
      [P('pr'), P('pr', { h: [14, 78], n: [24, 83], hL: [4, 80], hR: [5, 80], fL: [92, 82], fR: [93, 82] })]),
    // Fett verlieren (Intervalle)
    E('schattenboxen', 'Schattenboxen', 'F', 1, 'zeit', 40, false, ['Leicht in die Knie, abwechselnd locker nach vorne boxen.', 'Füße tippeln mit, Schultern locker.'], [],
      [P('st', { kL: [46, 70], kR: [56, 70], eL: [40, 34], hL: [24, 32], eR: [56, 36], hR: [52, 30] }), P('st', { kL: [46, 70], kR: [56, 70], eL: [44, 36], hL: [48, 30], eR: [62, 34], hR: [78, 32] })]),
    E('knieheben_gehen', 'Kniehebelauf im Gehen', 'F', 1, 'zeit', 40, false, ['Knie zügig abwechselnd bis Hüfthöhe, ohne zu springen.', 'Arme schwingen kräftig mit.'], [],
      [P('st', { kL: [38, 50], fL: [42, 70], eR: [60, 32], hR: [64, 22] }), P('st', { kR: [62, 50], fR: [58, 70], eL: [40, 32], hL: [36, 22] })]),
    E('hampelmann_step', 'Hampelmann ohne Sprung', 'F', 1, 'zeit', 40, false, ['Abwechselnd ein Bein zur Seite setzen und die Arme über den Kopf führen.', 'Kein Sprung, trotzdem zügig.'], [],
      [P('st'), P('st', { ...armsUp, kL: [40, 70], fL: [34, 92] })]),
    E('ausfall_wechsel', 'Ausfallschritt im Wechsel', 'F', 1, 'zeit', 40, false, ['Abwechselnd einen großen Schritt nach hinten, hinteres Knie Richtung Boden.', 'Oberkörper aufrecht, vorderes Knie über dem Fuß.'], [],
      [P('st'), P('st', { p: [52, 62], n: [50, 34], h: [50, 24], kL: [40, 76], fL: [40, 92], kR: [66, 86], fR: [78, 92] })]),
    E('seitschritt', 'Seitschritte mit Armen', 'F', 1, 'zeit', 40, false, ['Zügig zwei Schritte zur Seite und zurück, Arme ziehen mit.', 'Leicht in den Knien bleiben.'], [],
      [P('st', { p: [44, 52], kL: [38, 72], fL: [32, 92], ...armsSide }), P('st', { p: [56, 52], kR: [62, 72], fR: [68, 92] })]),
    E('bergsteiger', 'Bergsteiger langsam', 'F', 2, 'zeit', 30, false, ['Hohe Stützposition, Knie abwechselnd Richtung Brust ziehen.', 'Hüfte bleibt tief, Tempo kontrolliert.'], ['spine-load'],
      [P('pu', { kL: [44, 74], fL: [56, 84] }), P('pu', { kR: [44, 74], fR: [56, 84] })]),
    E('hampelmann', 'Hampelmann', 'F', 1, 'zeit', 40, false, ['Beine und Arme springend öffnen und schließen.', 'Weich auf den Fußballen landen.'], ['jump'],
      [P('st'), P('st', { ...armsUp, kL: [40, 70], fL: [32, 90], kR: [60, 70], fR: [68, 90] })]),
    E('high_knees', 'Kniehebelauf', 'F', 2, 'zeit', 30, false, ['Auf der Stelle laufen, Knie hoch.', 'Leise landen, Arme aktiv.'], ['jump'],
      [P('st', { kL: [38, 50], fL: [42, 68], fR: [53, 88] }), P('st', { kR: [62, 50], fR: [58, 68], fL: [47, 88] })]),
    E('squat_jump', 'Sprungkniebeuge', 'F', 2, 'zeit', 30, false, ['Tief in die Hocke und explosiv nach oben springen.', 'Weich landen, Knie zeigen nach außen.'], ['jump'],
      [P('st', squat), P('st', { ...armsUp, fL: [47, 82], fR: [53, 82], kL: [48, 62], kR: [52, 62], p: [50, 42], n: [50, 16], h: [50, 6] })]),
    E('skater', 'Skater-Sprünge', 'F', 2, 'zeit', 30, false, ['Seitlich von einem Bein aufs andere springen.', 'Kontrolliert landen, kurz stabilisieren.'], ['jump'],
      [P('st', { p: [42, 54], kR: [36, 76], fR: [30, 92], kL: [46, 74], fL: [60, 84] }), P('st', { p: [58, 54], kL: [64, 76], fL: [70, 92], kR: [54, 74], fR: [40, 84] })]),
    E('burpee', 'Burpee', 'F', 3, 'zeit', 30, false, ['Hocke, Beine nach hinten in den Stütz, zurück und hochspringen.', 'Nur mit stabilem Rumpf.'], ['jump', 'spine-load'],
      [P('st', squat), P('pu'), P('st', armsUp)]),
    // Kraft
    E('kniebeuge', 'Kniebeuge', 'K', 1, 'wdh', 12, false, ['Füße hüftbreit, Po nach hinten unten, Arme nach vorne.', 'Rücken lang, Knie zeigen in Richtung Zehen.'], [],
      [P('st', { eL: [44, 36], hL: [36, 40], eR: [56, 36], hR: [44, 40] }), P('st', squat)]),
    E('ausfall_rueck', 'Ausfallschritt rückwärts', 'K', 1, 'wdh', 10, true, ['Großer Schritt nach hinten, beide Knie beugen.', 'Über die vordere Ferse zurück in den Stand.'], [],
      [P('st'), P('st', { p: [52, 62], n: [50, 34], h: [50, 24], kL: [40, 76], fL: [40, 92], kR: [66, 86], fR: [78, 92] })]),
    E('wandsitzen', 'Wandsitzen', 'K', 1, 'zeit', 30, false, ['Rücken an die Wand, runterrutschen bis Knie etwa im rechten Winkel.', 'Gewicht auf den Fersen, ruhig atmen.'], [],
      [P('st', { p: [40, 62], n: [38, 36], h: [38, 26], kL: [60, 62], fL: [60, 92], kR: [61, 62], fR: [61, 92], hL: [48, 60], hR: [50, 60] }), P('st', { p: [40, 63], n: [38, 37], h: [38, 27], kL: [60, 63], fL: [60, 92], kR: [61, 63], fR: [61, 92], hL: [48, 61], hR: [50, 61] })]),
    E('liegestuetz_wand', 'Liegestütz an der Wand', 'K', 1, 'wdh', 12, false, ['Hände schulterbreit an die Wand, Körper gerade.', 'Brust zur Wand, kräftig zurückdrücken.'], [],
      [P('st', { h: [36, 14], n: [38, 24], p: [52, 52], eL: [28, 30], hL: [22, 26], eR: [29, 31], hR: [23, 27], kL: [58, 72], fL: [64, 92], kR: [59, 72], fR: [65, 92] }), P('st', { h: [30, 16], n: [33, 26], p: [50, 52], eL: [30, 38], hL: [22, 26], eR: [31, 39], hR: [23, 27], kL: [58, 72], fL: [64, 92], kR: [59, 72], fR: [65, 92] })]),
    E('liegestuetz_knie', 'Liegestütz auf den Knien', 'K', 2, 'wdh', 8, false, ['Hände unter den Schultern, Knie am Boden, Körper gerade.', 'Brust langsam Richtung Boden, kräftig hoch.'], [],
      [P('pu', { kL: [64, 90], fL: [80, 80], kR: [65, 90], fR: [81, 80], p: [52, 70] }), P('pu', { h: [18, 74], n: [26, 78], p: [52, 80], eL: [36, 82], eR: [37, 82], kL: [64, 90], fL: [80, 80], kR: [65, 90], fR: [81, 80] })]),
    E('liegestuetz', 'Liegestütz', 'K', 3, 'wdh', 8, false, ['Hände unter den Schultern, Körper wie ein Brett.', 'Kontrolliert runter, kräftig hoch.'], [],
      [P('pu'), P('pu', { h: [18, 76], n: [26, 80], p: [56, 80], eL: [38, 82], eR: [39, 82], kL: [73, 82] , kR: [74, 82] })]),
    E('unterarmstuetz', 'Unterarmstütz', 'K', 1, 'zeit', 25, false, ['Auf Unterarmen und Fußspitzen (oder Knien), Körper gerade.', 'Bauch und Po fest, nicht durchhängen.'], [],
      [P('pl'), P('pl', { p: [56, 71] })]),
    E('dips_stuhl', 'Dips am Stuhl', 'K', 2, 'wdh', 8, false, ['Hände hinter dir auf einen stabilen Stuhl, Beine aufgestellt.', 'Ellbogen nach hinten beugen, wieder hochdrücken.'], ['neck-load'],
      [P('st', { p: [40, 56], n: [38, 30], h: [38, 20], eL: [32, 44], hL: [30, 58], eR: [33, 44], hR: [31, 58], kL: [62, 60], fL: [64, 92], kR: [63, 60], fR: [65, 92] }), P('st', { p: [40, 70], n: [38, 44], h: [38, 34], eL: [24, 52], hL: [30, 58], eR: [25, 52], hR: [31, 58], kL: [60, 66], fL: [64, 92], kR: [61, 66], fR: [65, 92] })]),
    E('wadenheben', 'Wadenheben', 'K', 1, 'wdh', 15, false, ['Auf die Zehenspitzen hochdrücken und langsam absenken.', 'Zum Gleichgewicht leicht an der Wand festhalten.'], [],
      [P('st'), P('st', { h: [50, 6], n: [50, 16], p: [50, 44], kL: [48, 64], fL: [47, 86], kR: [52, 64], fR: [53, 86] })]),
    E('pike', 'Pike-Liegestütz', 'K', 3, 'wdh', 6, false, ['Po hoch wie ein umgedrehtes V, Kopf zwischen die Hände senken.', 'Nur für Fortgeschrittene.'], ['neck-load', 'overhead-load'],
      [P('pu', { p: [56, 44], h: [24, 74], n: [30, 70] }), P('pu', { p: [56, 46], h: [26, 86], n: [32, 80], eL: [20, 78], eR: [21, 78] })]),
    E('crunch', 'Crunch', 'K', 1, 'wdh', 12, false, ['Rückenlage, Schultern leicht anheben.', 'Nacken lang lassen.'], ['flexion-load', 'neck-load'],
      [P('su'), P('su', { h: [20, 74], n: [28, 80] })]),
    E('situp', 'Sit-up', 'K', 2, 'wdh', 10, false, ['Rückenlage, Oberkörper ganz aufrichten.', 'Langsam abrollen.'], ['flexion-load'],
      [P('su'), P('su', { h: [44, 50], n: [46, 60], eL: [52, 66], hL: [60, 68], eR: [53, 66], hR: [61, 68] })]),
    E('russian_twist', 'Russian Twist', 'K', 2, 'zeit', 30, false, ['Sitzend zurücklehnen und den Oberkörper von Seite zu Seite drehen.', 'Bauch fest.'], ['twist-load', 'flexion-load'],
      [P('su', { h: [40, 52], n: [42, 62], eL: [36, 72], hL: [30, 70], eR: [37, 72], hR: [31, 70] }), P('su', { h: [40, 52], n: [42, 62], eL: [52, 70], hL: [60, 68], eR: [53, 70], hR: [61, 68] })]),
  ];

  // ---------- Plan-Generator ----------
  const WEEK = [1, 1.1, 1.2, 0.9, 1.15, 1.25, 1.35, 0.95];
  const IV = { einsteiger: [30, 30], etwas: [40, 20], regelmaessig: [45, 15] };
  const GOALS = { ruecken: 'R', fett: 'F', kraft: 'K' };
  const clampAdj = (a) => Math.min(1.3, Math.max(0.8, +a || 1));

  /** Verbotene Tags für Setup und Woche (Spec: Ausschluss-Tabelle). */
  function banned(setup, week) {
    const b = new Set(), back = setup.back || [], any = back.some((x) => x !== 'keine');
    if (any) { b.add('twist-load'); if (week <= 4) b.add('jump'); }
    if (back.includes('bandscheibe')) ['flexion-load', 'prone-extension', 'jump', 'spine-load', 'nerve-stretch'].forEach((x) => b.add(x));
    if (back.includes('lws')) ['flexion-load', 'prone-extension', 'spine-load'].forEach((x) => b.add(x));
    if (back.includes('hws')) ['neck-load', 'overhead-load'].forEach((x) => b.add(x));
    if (setup.level === 'einsteiger' && week <= 2) b.add('jump');
    return b;
  }
  function allowed(setup, week) {
    const b = banned(setup, week);
    return EX.filter((e) => !e.tags.some((t) => b.has(t)) && !(setup.level === 'einsteiger' && e.lvl === 3));
  }
  const weekOf = (setup, done) => Math.floor((done || 0) / Math.max(1, setup.days || 3)) % 8 + 1;
  const rot = (arr, k) => (arr.length ? arr.map((_, i) => arr[(i + k) % arr.length]) : arr);
  const est = (st) => st.mode === 'zeit' ? st.work * (st.side ? 2 : 1) + st.rest : Math.round(st.reps * 3.5) * (st.side ? 2 : 1) + st.rest;

  /** Eine Einheit: deterministisch aus Setup, Zahl erledigter Einheiten und Anpassung. */
  function session(setup, done, adj) {
    const week = weekOf(setup, done), f = WEEK[week - 1] * clampAdj(adj), pool = allowed(setup, week);
    const goals = (setup.goals || []).map((x) => GOALS[x]).filter(Boolean);
    const type = goals.length ? goals[(done || 0) % goals.length] : 'K';
    const [w0, r0] = IV[setup.level] || IV.etwas;
    const mk = (e, work, rest) => e.mode === 'zeit'
      ? { ex: e.id, mode: 'zeit', work: Math.round(work * (e.goal === 'F' ? Math.min(f, 1.2) : f)), rest, side: e.sides }
      : { ex: e.id, mode: 'wdh', reps: Math.max(3, Math.round(e.std * f)), rest, side: e.sides };
    const warm = rot(pool.filter((e) => e.goal === 'mob'), done || 0).slice(0, 4).map((e) => ({ ex: e.id, mode: 'zeit', work: 50, rest: 10, side: false }));
    const cool = rot(pool.filter((e) => e.goal === 'stretch'), done || 0).slice(0, 3).map((e) => ({ ex: e.id, mode: 'zeit', work: e.sides ? 25 : 45, rest: 10, side: e.sides }));
    const main = [], cand = rot(pool.filter((e) => e.goal === type), done || 0), small = cand.length < 5;
    const pick = cand.slice(0, Math.min(5, cand.length));
    const target = (setup.minutes || 30) * 60 - [...warm, ...cool].reduce((s, x) => s + est(x), 0);
    if (pick.length) {
      for (let guard = 0; guard < 60; guard++) {
        const e = pick[main.length % pick.length];
        const st = type === 'F' ? mk(e, e.mode === 'zeit' ? w0 : 0, r0) : mk(e, e.std, e.mode === 'zeit' ? 20 : 30);
        const cur = main.reduce((s, x) => s + est(x), 0);
        if (cur + est(st) > target * 1.05 && main.length) break;
        main.push(st);
      }
    }
    const sec = [...warm, ...main, ...cool].reduce((s, x) => s + est(x), 0);
    return { week, type, small, warm, main, cool, sec };
  }

  const api = { TAGS, EX, J, allowed, banned, session, weekOf, est };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.JPSport = api;
})(typeof window !== 'undefined' ? window : globalThis);
