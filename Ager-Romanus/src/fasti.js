// Ordinary consuls of the Roman Republic, 330–27 BCE, after the Fasti Capitolini as tabulated in
// T. R. S. Broughton, The Magistrates of the Roman Republic (1951–52). Suffects are listed separately (SUFFECTS); a year
// without a pair has no entry, and 45 has Caesar alone. The earlier extension follows Degrassi's Fasti Capitolini
// (1954) and Livy 8–9, especially in the gap of 328–321. See docs/FOURTH-CENTURY-CIVIC.md.
// Keep the Varronian year numbers used by the campaigns. A dictator's appointment by itself does not make a
// dictator year. Both consuls are recorded for 322, for instance (Livy 8.38–40, Fasti Triumphales).
export const DICTATOR_YEARS = Object.freeze([324, 309, 301]);
export const CONSULAR_NOTES = Object.freeze({
  329: 'Livy 8.20 dates their entry to the Kalends of Quinctilis. Aemilius received the name Privernas during his term.',
  328: 'Livy 8.22 gives these names. The Capitol inscription is missing here and the names vary in other accounts.',
  326: 'Livy 8.23 gives Mugillanus for Papirius and reports Cursor in other annals.',
  323: 'Livy 8.37 reports two readings for the second consul, Aemilius and Aulius.',
  307: 'Livy 9.44 reports that Piso omitted both this year and the next.',
  306: 'Livy 9.44 reports that Piso omitted this year and the preceding year.',
});
const PRAENOMINA = { A: 'Aulus', Ap: 'Appius', C: 'Gaius', Cn: 'Gnaeus', D: 'Decimus', L: 'Lucius', M: 'Marcus', "M'": 'Manius', Mam: 'Mamercus', N: 'Numerius', P: 'Publius', Q: 'Quintus', Ser: 'Servius', Sex: 'Sextus', Sp: 'Spurius', T: 'Titus', Ti: 'Tiberius', Imp: 'Imperator' };
const RAW = `330 L. Papirius Crassus II|L. Plautius Venno
329 L. Aemilius Mamercinus II|C. Plautius Decianus
328 P. Plautius Proculus|P. Cornelius Scapula
327 L. Cornelius Lentulus|Q. Publilius Philo II
326 C. Poetelius Libo Visolus III|L. Papirius Cursor
325 L. Furius Camillus II|D. Junius Brutus Scaeva
323 C. Sulpicius Longus II|Q. Aulius Cerretanus
322 Q. Fabius Maximus Rullianus|L. Fulvius Curvus
321 T. Veturius Calvinus II|Sp. Postumius Albinus Caudinus II
320 L. Papirius Cursor II|Q. Publilius Philo III
319 L. Papirius Cursor III|Q. Aulius Cerretanus II
318 L. Plautius Venno|M. Foslius Flaccinator
317 Q. Aemilius Barbula|C. Junius Bubulcus Brutus
316 Sp. Nautius Rutilus|M. Popillius Laenas
315 L. Papirius Cursor IV|Q. Publilius Philo IV
314 M. Poetelius Libo|C. Sulpicius Longus III
313 L. Papirius Cursor V|C. Junius Bubulcus Brutus II
312 M. Valerius Maximus|P. Decius Mus
311 C. Junius Bubulcus Brutus III|Q. Aemilius Barbula II
310 Q. Fabius Maximus Rullianus II|C. Marcius Rutilus
308 P. Decius Mus II|Q. Fabius Maximus Rullianus III
307 Ap. Claudius Caecus|L. Volumnius Flamma Violens
306 Q. Marcius Tremulus|P. Cornelius Arvina
305 L. Postumius Megellus|Ti. Minucius Augurinus
304 P. Sempronius Sophus|P. Sulpicius Saverrio
303 Ser. Cornelius Lentulus|L. Genucius Aventinensis
302 M. Livius Denter|M. Aemilius Paullus
300 M. Valerius Corvus V|Q. Appuleius Pansa
299 M. Fulvius Paetinus|T. Manlius Torquatus
298 L. Cornelius Scipio Barbatus|Cn. Fulvius Maximus Centumalus
297 Q. Fabius Maximus Rullianus IV|P. Decius Mus III
296 L. Volumnius Flamma Violens II|Ap. Claudius Caecus II
295 Q. Fabius Maximus Rullianus V|P. Decius Mus IV
294 L. Postumius Megellus II|M. Atilius Regulus
293 L. Papirius Cursor|Sp. Carvilius Maximus
292 Q. Fabius Maximus Gurges|D. Junius Brutus Scaeva
291 L. Postumius Megellus III|C. Junius Bubulcus Brutus
290 P. Cornelius Rufinus|M'. Curius Dentatus
289 M. Valerius Maximus Corvinus II|Q. Caedicius Noctua
288 Q. Marcius Tremulus II|P. Cornelius Arvina II
287 M. Claudius Marcellus|C. Nautius Rutilus
286 M. Valerius Maximus|C. Aelius Paetus
285 C. Claudius Canina|M. Aemilius Lepidus
284 C. Servilius Tucca|L. Caecilius Metellus Denter
283 P. Cornelius Dolabella|Cn. Domitius Calvinus Maximus
282 C. Fabricius Luscinus|Q. Aemilius Papus
281 L. Aemilius Barbula|Q. Marcius Philippus
280 P. Valerius Laevinus|Ti. Coruncanius
279 P. Sulpicius Saverrio|P. Decius Mus
278 C. Fabricius Luscinus II|Q. Aemilius Papus II
277 P. Cornelius Rufinus II|C. Junius Bubulcus Brutus II
276 Q. Fabius Maximus Gurges II|C. Genucius Clepsina
275 M'. Curius Dentatus II|L. Cornelius Lentulus Caudinus
274 M'. Curius Dentatus III|Ser. Cornelius Merenda
273 C. Fabius Licinus|C. Claudius Canina II
272 L. Papirius Cursor II|Sp. Carvilius Maximus II
271 C. Quinctius Claudus|L. Genucius Clepsina
270 C. Genucius Clepsina II|Cn. Cornelius Blasio
269 Q. Ogulnius Gallus|C. Fabius Pictor
268 P. Sempronius Sophus|Ap. Claudius Russus
267 M. Atilius Regulus|L. Julius Libo
266 D. Junius Pera|N. Fabius Pictor
265 Q. Fabius Maximus Gurges|L. Mamilius Vitulus
264 Ap. Claudius Caudex|M. Fulvius Flaccus
263 M'. Valerius Maximus Messalla|M'. Otacilius Crassus
262 L. Postumius Megellus|Q. Mamilius Vitulus
261 L. Valerius Flaccus|T. Otacilius Crassus
260 Cn. Cornelius Scipio Asina|C. Duilius
259 L. Cornelius Scipio|C. Aquillius Florus
258 A. Atilius Caiatinus|C. Sulpicius Paterculus
257 C. Atilius Regulus|Cn. Cornelius Blasio II
256 L. Manlius Vulso Longus|Q. Caedicius
255 Ser. Fulvius Paetinus Nobilior|M. Aemilius Paullus
254 Cn. Cornelius Scipio Asina II|A. Atilius Caiatinus II
253 Cn. Servilius Caepio|C. Sempronius Blaesus
252 C. Aurelius Cotta|P. Servilius Geminus
251 L. Caecilius Metellus|C. Furius Pacilus
250 C. Atilius Regulus II|L. Manlius Vulso Longus II
249 P. Claudius Pulcher|L. Junius Pullus
248 C. Aurelius Cotta II|P. Servilius Geminus II
247 L. Caecilius Metellus II|N. Fabius Buteo
246 M'. Otacilius Crassus II|M. Fabius Licinus
245 M. Fabius Buteo|C. Atilius Bulbus
244 A. Manlius Torquatus Atticus|C. Sempronius Blaesus II
243 C. Fundanius Fundulus|C. Sulpicius Galus
242 C. Lutatius Catulus|A. Postumius Albinus
241 A. Manlius Torquatus Atticus II|Q. Lutatius Cerco
240 C. Claudius Centho|M. Sempronius Tuditanus
239 C. Mamilius Turrinus|Q. Valerius Falto
238 Ti. Sempronius Gracchus|P. Valerius Falto
237 L. Cornelius Lentulus Caudinus|Q. Fulvius Flaccus
236 P. Cornelius Lentulus Caudinus|C. Licinius Varus
235 T. Manlius Torquatus|C. Atilius Bulbus II
234 L. Postumius Albinus|Sp. Carvilius Maximus Ruga
233 Q. Fabius Maximus Verrucosus|M'. Pomponius Matho
232 M. Aemilius Lepidus|M. Publicius Malleolus
231 M. Pomponius Matho|C. Papirius Maso
230 M. Aemilius Barbula|M. Junius Pera
229 L. Postumius Albinus II|Cn. Fulvius Centumalus
228 Sp. Carvilius Maximus Ruga II|Q. Fabius Maximus Verrucosus II
227 P. Valerius Flaccus|M. Atilius Regulus
226 M. Valerius Messalla|L. Apustius Fullo
225 L. Aemilius Papus|C. Atilius Regulus
224 T. Manlius Torquatus II|Q. Fulvius Flaccus II
223 C. Flaminius|P. Furius Philus
222 M. Claudius Marcellus|Cn. Cornelius Scipio Calvus
221 P. Cornelius Scipio Asina|M. Minucius Rufus
220 C. Lutatius Catulus|L. Veturius Philo
219 L. Aemilius Paullus|M. Livius Salinator
218 P. Cornelius Scipio|Ti. Sempronius Longus
217 Cn. Servilius Geminus|C. Flaminius II
216 L. Aemilius Paullus II|C. Terentius Varro
215 L. Postumius Albinus III|Ti. Sempronius Gracchus
214 Q. Fabius Maximus Verrucosus IV|M. Claudius Marcellus III
213 Q. Fabius Maximus|Ti. Sempronius Gracchus II
212 Q. Fulvius Flaccus III|Ap. Claudius Pulcher
211 Cn. Fulvius Centumalus Maximus|P. Sulpicius Galba Maximus
210 M. Claudius Marcellus IV|M. Valerius Laevinus II
209 Q. Fabius Maximus Verrucosus V|Q. Fulvius Flaccus IV
208 M. Claudius Marcellus V|T. Quinctius Crispinus
207 C. Claudius Nero|M. Livius Salinator II
206 L. Veturius Philo|Q. Caecilius Metellus
205 P. Cornelius Scipio|P. Licinius Crassus Dives
204 M. Cornelius Cethegus|P. Sempronius Tuditanus
203 Cn. Servilius Caepio|C. Servilius Geminus
202 M. Servilius Pulex Geminus|Ti. Claudius Nero
201 Cn. Cornelius Lentulus|P. Aelius Paetus
200 P. Sulpicius Galba Maximus II|C. Aurelius Cotta
199 L. Cornelius Lentulus|P. Villius Tappulus
198 T. Quinctius Flamininus|Sex. Aelius Paetus Catus
197 C. Cornelius Cethegus|Q. Minucius Rufus
196 L. Furius Purpureo|M. Claudius Marcellus
195 L. Valerius Flaccus|M. Porcius Cato
194 P. Cornelius Scipio Africanus II|Ti. Sempronius Longus
193 L. Cornelius Merula|Q. Minucius Thermus
192 L. Quinctius Flamininus|Cn. Domitius Ahenobarbus
191 P. Cornelius Scipio Nasica|M'. Acilius Glabrio
190 L. Cornelius Scipio Asiaticus|C. Laelius
189 M. Fulvius Nobilior|Cn. Manlius Vulso
188 M. Valerius Messalla|C. Livius Salinator
187 M. Aemilius Lepidus|C. Flaminius
186 Sp. Postumius Albinus|Q. Marcius Philippus
185 Ap. Claudius Pulcher|M. Sempronius Tuditanus
184 P. Claudius Pulcher|L. Porcius Licinus
183 M. Claudius Marcellus|Q. Fabius Labeo
182 Cn. Baebius Tamphilus|L. Aemilius Paullus
181 P. Cornelius Cethegus|M. Baebius Tamphilus
180 A. Postumius Albinus Luscus|C. Calpurnius Piso
179 Q. Fulvius Flaccus|L. Manlius Acidinus Fulvianus
178 M. Junius Brutus|A. Manlius Vulso
177 C. Claudius Pulcher|Ti. Sempronius Gracchus
176 Cn. Cornelius Scipio Hispallus|Q. Petillius Spurinus
175 P. Mucius Scaevola|M. Aemilius Lepidus II
174 Sp. Postumius Albinus Paullulus|Q. Mucius Scaevola
173 L. Postumius Albinus|M. Popillius Laenas
172 C. Popillius Laenas|P. Aelius Ligus
171 P. Licinius Crassus|C. Cassius Longinus
170 A. Hostilius Mancinus|A. Atilius Serranus
169 Q. Marcius Philippus II|Cn. Servilius Caepio
168 L. Aemilius Paullus II|C. Licinius Crassus
167 Q. Aelius Paetus|M. Junius Pennus
166 M. Claudius Marcellus|C. Sulpicius Galus
165 T. Manlius Torquatus|Cn. Octavius
164 A. Manlius Torquatus|Q. Cassius Longinus
163 Ti. Sempronius Gracchus II|M'. Juventius Thalna
162 P. Cornelius Scipio Nasica Corculum|C. Marcius Figulus
161 M. Valerius Messalla|C. Fannius Strabo
160 L. Anicius Gallus|M. Cornelius Cethegus
159 Cn. Cornelius Dolabella|M. Fulvius Nobilior
158 M. Aemilius Lepidus|C. Popillius Laenas II
157 Sex. Julius Caesar|L. Aurelius Orestes
156 L. Cornelius Lentulus Lupus|C. Marcius Figulus II
155 P. Cornelius Scipio Nasica Corculum II|M. Claudius Marcellus II
154 Q. Opimius|L. Postumius Albinus
153 Q. Fulvius Nobilior|T. Annius Luscus
152 M. Claudius Marcellus III|L. Valerius Flaccus
151 L. Licinius Lucullus|A. Postumius Albinus
150 T. Quinctius Flamininus|M'. Acilius Balbus
149 L. Marcius Censorinus|M'. Manilius
148 Sp. Postumius Albinus Magnus|L. Calpurnius Piso Caesoninus
147 P. Cornelius Scipio Aemilianus|C. Livius Drusus
146 Cn. Cornelius Lentulus|L. Mummius
145 Q. Fabius Maximus Aemilianus|L. Hostilius Mancinus
144 Ser. Sulpicius Galba|L. Aurelius Cotta
143 Ap. Claudius Pulcher|Q. Caecilius Metellus Macedonicus
142 L. Caecilius Metellus Calvus|Q. Fabius Maximus Servilianus
141 Cn. Servilius Caepio|Q. Pompeius
140 C. Laelius Sapiens|Q. Servilius Caepio
139 Cn. Calpurnius Piso|M. Popillius Laenas
138 P. Cornelius Scipio Nasica Serapio|D. Junius Brutus
137 M. Aemilius Lepidus Porcina|C. Hostilius Mancinus
136 L. Furius Philus|Sex. Atilius Serranus
135 Ser. Fulvius Flaccus|Q. Calpurnius Piso
134 P. Cornelius Scipio Aemilianus II|C. Fulvius Flaccus
133 P. Mucius Scaevola|L. Calpurnius Piso Frugi
132 P. Popillius Laenas|P. Rupilius
131 P. Licinius Crassus Dives Mucianus|L. Valerius Flaccus
130 L. Cornelius Lentulus|M. Perperna
129 C. Sempronius Tuditanus|M'. Aquillius
128 Cn. Octavius|T. Annius Rufus
127 L. Cassius Longinus Ravilla|L. Cornelius Cinna
126 M. Aemilius Lepidus|L. Aurelius Orestes
125 M. Plautius Hypsaeus|M. Fulvius Flaccus
124 C. Cassius Longinus|C. Sextius Calvinus
123 Q. Caecilius Metellus|T. Quinctius Flamininus
122 Cn. Domitius Ahenobarbus|C. Fannius
121 L. Opimius|Q. Fabius Maximus
120 P. Manilius|C. Papirius Carbo
119 L. Caecilius Metellus|L. Aurelius Cotta
118 M. Porcius Cato|Q. Marcius Rex
117 L. Caecilius Metellus Diadematus|Q. Mucius Scaevola
116 C. Licinius Geta|Q. Fabius Maximus Eburnus
115 M. Aemilius Scaurus|M. Caecilius Metellus
114 M'. Acilius Balbus|C. Porcius Cato
113 C. Caecilius Metellus Caprarius|Cn. Papirius Carbo
112 M. Livius Drusus|L. Calpurnius Piso Caesoninus
111 P. Cornelius Scipio Nasica|L. Calpurnius Bestia
110 M. Minucius Rufus|Sp. Postumius Albinus
109 Q. Caecilius Metellus|M. Junius Silanus
108 Ser. Sulpicius Galba|Hortensius
107 C. Marius|L. Cassius Longinus
106 Q. Servilius Caepio|C. Atilius Serranus
105 P. Rutilius Rufus|Cn. Mallius Maximus
104 C. Marius II|C. Flavius Fimbria
103 C. Marius III|L. Aurelius Orestes
102 C. Marius IV|Q. Lutatius Catulus
101 C. Marius V|M'. Aquillius
100 C. Marius VI|L. Valerius Flaccus
99 M. Antonius|A. Postumius Albinus
98 Q. Caecilius Metellus Nepos|T. Didius
97 Cn. Cornelius Lentulus|P. Licinius Crassus
96 Cn. Domitius Ahenobarbus|C. Cassius Longinus
95 L. Licinius Crassus|Q. Mucius Scaevola
94 C. Coelius Caldus|L. Domitius Ahenobarbus
93 C. Valerius Flaccus|M. Herennius
92 C. Claudius Pulcher|M. Perperna
91 L. Marcius Philippus|Sex. Julius Caesar
90 L. Julius Caesar|P. Rutilius Lupus
89 Cn. Pompeius Strabo|L. Porcius Cato
88 L. Cornelius Sulla|Q. Pompeius Rufus
87 Cn. Octavius|L. Cornelius Cinna
86 L. Cornelius Cinna II|C. Marius VII
85 L. Cornelius Cinna III|Cn. Papirius Carbo
84 Cn. Papirius Carbo II|L. Cornelius Cinna IV
83 L. Cornelius Scipio Asiaticus|C. Norbanus
82 C. Marius the younger|Cn. Papirius Carbo III
81 M. Tullius Decula|Cn. Cornelius Dolabella
80 L. Cornelius Sulla Felix II|Q. Caecilius Metellus Pius
79 P. Servilius Vatia|Ap. Claudius Pulcher
78 M. Aemilius Lepidus|Q. Lutatius Catulus
77 D. Junius Brutus|Mam. Aemilius Lepidus Livianus
76 Cn. Octavius|C. Scribonius Curio
75 L. Octavius|C. Aurelius Cotta
74 L. Licinius Lucullus|M. Aurelius Cotta
73 M. Terentius Varro Lucullus|C. Cassius Longinus
72 L. Gellius|Cn. Cornelius Lentulus Clodianus
71 P. Cornelius Lentulus Sura|Cn. Aufidius Orestes
70 Cn. Pompeius Magnus|M. Licinius Crassus
69 Q. Hortensius Hortalus|Q. Caecilius Metellus
68 L. Caecilius Metellus|Q. Marcius Rex
67 C. Calpurnius Piso|M'. Acilius Glabrio
66 M'. Aemilius Lepidus|L. Volcacius Tullus
65 L. Aurelius Cotta|L. Manlius Torquatus
64 L. Julius Caesar|C. Marcius Figulus
63 M. Tullius Cicero|C. Antonius Hybrida
62 D. Junius Silanus|L. Licinius Murena
61 M. Pupius Piso Frugi Calpurnianus|M. Valerius Messalla Niger
60 L. Afranius|Q. Caecilius Metellus Celer
59 C. Julius Caesar|M. Calpurnius Bibulus
58 L. Calpurnius Piso Caesoninus|A. Gabinius
57 P. Cornelius Lentulus Spinther|Q. Caecilius Metellus Nepos
56 Cn. Cornelius Lentulus Marcellinus|L. Marcius Philippus
55 Cn. Pompeius Magnus II|M. Licinius Crassus II
54 L. Domitius Ahenobarbus|Ap. Claudius Pulcher
53 Cn. Domitius Calvinus|M. Valerius Messalla Rufus
52 Cn. Pompeius Magnus III|Q. Caecilius Metellus Pius Scipio
51 Ser. Sulpicius Rufus|M. Claudius Marcellus
50 L. Aemilius Paullus|C. Claudius Marcellus
49 C. Claudius Marcellus|L. Cornelius Lentulus Crus
48 C. Julius Caesar II|P. Servilius Isauricus
47 Q. Fufius Calenus|P. Vatinius
46 C. Julius Caesar III|M. Aemilius Lepidus
45 C. Julius Caesar IV
44 C. Julius Caesar V|M. Antonius
43 C. Vibius Pansa Caetronianus|A. Hirtius
42 M. Aemilius Lepidus II|L. Munatius Plancus
41 L. Antonius|P. Servilius Isauricus II
40 Cn. Domitius Calvinus II|C. Asinius Pollio
39 L. Marcius Censorinus|C. Calvisius Sabinus
38 Ap. Claudius Pulcher|C. Norbanus Flaccus
37 M. Vipsanius Agrippa|L. Caninius Gallus
36 L. Gellius Poplicola|M. Cocceius Nerva
35 L. Cornificius|Sex. Pompeius
34 M. Antonius II|L. Scribonius Libo
33 Imp. Caesar II|L. Volcacius Tullus
32 Cn. Domitius Ahenobarbus|C. Sosius
31 Imp. Caesar III|M. Valerius Messalla Corvinus
30 Imp. Caesar IV|M. Licinius Crassus
29 Imp. Caesar V|Sex. Appuleius
28 Imp. Caesar VI|M. Vipsanius Agrippa II
27 Imp. Caesar Augustus VII|M. Vipsanius Agrippa III`;
const spelled = name => name.replace(/^([A-Z][a-z']*)\. /, (_, p) => `${PRAENOMINA[p]} `);
export const FASTI = Object.freeze(Object.fromEntries(RAW.split('\n').map(line => { const at = line.indexOf(' '); return [line.slice(0, at), Object.freeze(line.slice(at + 1).split('|').map(spelled))]; })));
// Suffect consuls, who took the place of a consul who died, fell or abdicated during the year (Broughton, MRR).
// Shown beside the year's pair; the ordinary consuls set the levy for the year.
export const SUFFECTS = Object.freeze({
  305: 'M. Fulvius Curvus Paetinus for Ti. Minucius Augurinus, who died of wounds in one account (Livy 9.44, Fasti Capitolini)',
  215: 'M. Claudius Marcellus for the fallen L. Postumius Albinus; he abdicated on a flaw in the auspices, and Q. Fabius Maximus took his place (Livy 23.31)',
  176: 'C. Valerius Laevinus for Cn. Cornelius Scipio Hispallus, who died in office (Livy 41.16–17)',
  162: 'P. Cornelius Lentulus and Cn. Domitius Ahenobarbus after both consuls abdicated on a flaw in their election (Cicero, Nat. D. 2.11)',
  154: "M'. Acilius Glabrio for L. Postumius Albinus, who died in office",
  108: 'M. Aurelius Scaurus for L. Hortensius, condemned before he took office',
  86: 'L. Valerius Flaccus for C. Marius, who died on 13 January',
  45: 'Q. Fabius Maximus and C. Trebonius, then C. Caninius Rebilus for a single day, after Caesar laid down his sole consulship',
  44: 'P. Cornelius Dolabella for the murdered Caesar',
  43: 'Octavian and Q. Pedius for Hirtius and Pansa, who fell at Mutina; then C. Carrinas and P. Ventidius',
});
