# direction-assistant (Smerový asistent)
An accessible walking assistant for blind and visually impaired people. It helps you walk in a straight line, navigate routes you recorded yourself, find out where you are, explore places nearby and plan walking routes along streets. It uses the compass, GPS, spatial audio, voice and vibration, and it works with VoiceOver (iPhone) and TalkBack (Android) alone. Slovak and English.

## Links
- **Web app (iPhone and any phone), current version 60:** https://matusbob.github.io/direction-assistant/
  - Open it in Safari over this HTTPS link and allow motion/orientation and location when asked.
  - Install it: Share → Add to Home Screen. The home-screen icon always loads the newest version.
  - The version number is at the bottom of the screen, next to the language button.
- **Android app (APK), version 1.3, for Android 10 and newer (made for a Pixel 7 with TalkBack):** https://matusbob.github.io/direction-assistant/downloads/smerovy-asistent.apk
  - 121,956 bytes, SHA-256 `97526cd14d250f4ba6f8e2acdf5baf04496e3f830b7099ebd55f9fa90c761e1c`.
  - It has the whole web app inside it (from version 1.2), and the straight line (1.2) and route navigation (1.3) keep working with the screen locked (see [Android app](#android-app-experimental)).
  - From version 1.1 on, the app updates itself (see [Updates](#updates)). Version 1.0 has to be updated by hand once, by installing the APK from the link again.
  - How to install it: see [Installing the APK](#installing-the-apk).
- **Source code:** https://github.com/matusbob/direction-assistant

## Stručne po slovensky
**Webová aplikácia** (verzia 70, https://matusbob.github.io/direction-assistant/) vie:

- **Čítačka textu** (verzia 70, experimentálne; Rýchle akcie, Čítanie textu, alebo https://matusbob.github.io/direction-assistant/reader.html):
  - namierite kameru na text a čítačka navádza: „Text pokračuje vľavo, posuňte telefón doľava“, „Oddiaľte telefón“, „Držte telefón pokojne“;
  - rozlíši obrázok od textu: „Vidím obrázok, nie text. Papier pokračuje dole, posuňte telefón nižšie“ alebo „Hore je obrázok, text je dole“;
  - pred fotkou skúsi text prečítať: keď je hore nohami alebo na boku, povie to a nefotí; keď je text v poriadku, povie „V zábere je 6 riadkov“ a sama odfotí;
  - po fotke povie, čo chýba („Text je odrezaný vľavo, posuňte telefón doľava“, „Chýba spodok textu“); keď posuniete, sama odfotí ďalšiu časť a časti spojí (spoločné riadky a slová iba raz, slovo odrezané na okraji z fotky, kde je celé);
  - keď je text celý, prečíta ho nahlas po vetách (pozastaviť, pokračovať, ďalšia a predchádzajúca veta) a text je aj na stránke pod nadpisom Prečítaný text;
  - číta v telefóne bez internetu (Tesseract, slovenčina, čeština, angličtina; prvé spustenie stiahne asi 6 MB) alebo cez Gemini s vlastným bezplatným kľúčom (presnejšie, fotky idú do Googlu);
  - v aplikácii pre Android kamera zatiaľ nejde (otvorte čítačku v Chrome); vybrať hotové fotky z telefónu ide všade;
- **Prehľadná s čítačom obrazovky** (verzia 69): nadpisy, po ktorých sa dá skákať rotorom (VoiceOver) alebo po nadpisoch (TalkBack):
  - **Smerový Asistent**: stav, Štart, Nastaviť smer, Hotovo s týmto úsekom;
  - **Navigácia**: Uložené trasy, pokyny trasy a počas trasy alebo cesty **Práve prebieha** (Kde som na ceste, Body trasy, Prepočítať trasu…);
  - **Rýchle akcie** v skupinách Kde som, Miesta a hľadanie, Priechody a mapa, Hlásenia;
  - **Okolie a vyskúšanie**, **Nastavenia**; každá sekcia nastavení je nadpis s tlačidlom, ktoré ju rozbalí alebo zbalí (na začiatku zbalené, pamätá si to), nová sekcia **Cesta vlakom, autobusom a električkou**;
  - popis aplikácie je dole, nad tlačidlom Späť na začiatok.
- **Cesta pešo + vlak, autobus alebo električka** (nové vo verzii 66, experimentálne):
  - pri mieste (z hľadania, Okolia, Mojich miest: tlačidlo **Vlak, bus, električka sem**, alebo v možnostiach miesta **Spojenie vlakom, autobusom alebo električkou**) nájde spojenia z miesta, kde stojíte: „Odchod 9:59 (o 40 min), príchod 10:56, 57 min, bez prestupu: pešo 4 min do: Nové Zámky; vlak railjet 270 smer Praha hl. n., odchod 10:03 …“; kurzor je na najskoršom, ďalšie tlačidlom Neskoršie spojenia;
  - **moja zastávka** (verzia 68): pri uloženom mieste v zozname spojení **Nastaviť moju zastávku pre toto miesto** ukáže zastávky okolo miesta (každú raz, najbližšiu prvú) a spojenia potom končia na nej, napríklad Katedra žurnalistiky → Šafárikovo nám.; keď sa električka na konečnej otáča a ide ďalej k mojej zastávke (v cestovných poriadkoch sú to dva spoje, takže plánovač ponúka vystúpiť skôr), aplikácia povie „na zastávke Nám. Ľ. Štúra sa otáča, zostaňte sedieť“ a vystúpiť až na mojej zastávke;
  - pešo z mojej zastávky ďalej po **mojej uloženej trase**, ak začína tam, kde som, a končí tam, kde úsek (nastavenie, zapnuté);
  - **čas navyše na prestup** (nastavenie, predvolených 5 min; spojenia s kratším prestupom sa neponúknu) a **„Pripravte sa vystúpiť: o 3 min ste v …“** (nastavenie 2, 3 alebo 5 min, podľa GPS počas jazdy, inak podľa cestovného poriadku);
  - chôdza k zastávke a od nej môže trvať až 45 minút (od verzie 67; predvolených 15 minút Transitous nestačilo napríklad z Lesnej 6 na stanicu v Nových Zámkoch, 2,5 km);
  - spojenie otvorí celú cestu vopred aj so zastávkami po ceste a ich časmi (tak si ho viete pozrieť), a **Spustiť cestu**;
  - cesta: pešie časti so zvyčajnou navigáciou; na zastávke „Nastúpte: autobus 40 smer Nové SND, odchod 9:30 z: Hlavná stanica (nástupište alebo koľaj D). Vystúpite: …“, pred odchodom odpočítavanie **podľa cestovného poriadku** (5, 3, 2, 1 min, približne 30 s, teraz; poriadok má len minúty a spoj môže meškať, preto „približne“); počas jazdy podľa GPS „Za vami je 50 % jazdy, do: Bratislava hl. st. ešte 24 km, príchod 9:56.“ (20, 50, 75, 90 a 95 %, nastaviteľné), „Ďalšia zastávka: Galanta, 9:21.“, „Pripravte sa vystúpiť: ďalšia zastávka je …“ (aj keď vlak stanice nehlási) a „Vystúpte: …“ s vibráciou; potom ďalšia časť sama (po minúte) alebo hneď tlačidlom **Vystúpil som, pokračovať**; **Kde som na ceste** povie, koľko je za vami, ďalšiu zastávku a čo príde potom; **Ukončiť cestu verejnou dopravou**;
  - cestovné poriadky sú z **Transitous** (transitous.org, bezplatný otvorený vyhľadávač spojení z verejných cestovných poriadkov): vlaky na Slovensku (ZSSK aj zahraničné) a električky, autobusy a trolejbusy v Bratislave (DPB). **Mestské autobusy v iných mestách (Nové Zámky, Banská Bystrica) zatiaľ nepozná** a meškania na Slovensku nemá (časy sú podľa poriadku). Na iPhone webová aplikácia počas jazdy potrebuje zapnutú obrazovku (pri zamknutej iPhone GPS stránke nedáva).
- **Licencia:** aplikácia je otvorený kód pod licenciou MIT (súbor LICENSE).

- **Naposledy použité navrchu** (nové vo verzii 65, dve nastavenia v časti Miesta, obrazovka a ostatné, obe predvolene zapnuté):
  - keď pomenúvate bod (označenie bodu pri nahrávaní trasy, Uložiť toto miesto), navrchu zoznamu sú názvy, ktoré ste naposledy použili (najviac 8, najnovší prvý), aj vaše vlastné napísané (napríklad „Bytovka“); pod nimi „Vlastný názov…“ a potom ostatné (Vchod, Východ…);
  - v Uložených trasách sú v Mojich miestach aj v Trasách navrchu tie, ktoré ste naposledy použili (navigovali, späť, naplánovali sem, z Čo je blízko) alebo uložili. Po vypnutí sú v poradí, v akom ste ich uložili.

- **Kontrola smeru na začiatku trasy** (nové vo verzii 64, nastavenie v časti Čo hovorí trasa, predvolene 30 m): keď vyjdete z budovy na neznámom mieste, počas prvých metrov trasy aplikácia každých 5 m (podľa GPS) povie, či sa k bodu približujete: „Dobrý smer, 35 m.“, alebo „Pozor, vzďaľujete sa. Bod je vľavo vzadu, 40 m.“ (s vibráciou), prípadne „Nepribližujete sa. Bod je vpravo, 38 m.“ Zlý smer tak zistíte po pár metroch, nie po desiatkach. Dá sa nastaviť na 20, 30 alebo 50 m alebo vypnúť. GPS sa pri budovách mýli aj o 10 m, takže prvé hlásenie môže byť nepresné; dôležitý je smer, ktorým sa čísla menia.
- **Zoznam trás po naplánovaní** (verzia 64): rovnaké trasy sú jedna položka so všetkými názvami („Po chodníkoch (podľa mapy), najkratšia trasa, bez schodov: 425 m, asi 5 min, pokynov: 3, odbočiek: 1, …“), najkratšia je prvá a **kurzor (VoiceOver) skočí rovno na ňu**, takže ju vyberiete jedným ťuknutím. Na ktorú trasu má kurzor skočiť, zmeníte v Nastaveniach („Po naplánovaní dať kurzor na“).
- **Počet odbočiek** (verzia 64): každá trasa v zozname povie, koľkokrát sa odbočuje („odbočiek: 2“), alebo „bez odbočiek, stále rovno“, takže hneď viete, či pôjdete napríklad 500 m stále rovno.
- **Po poslednej odbočke** (verzia 64, nastavenie, predvolene zapnuté): „Odbočte vpravo, 60 m. Potom už stále rovno až do cieľa, 180 m.“ Trasa celkom bez odbočiek to povie hneď na začiatku: „Celá trasa je stále rovno, 180 m.“
- **Koľko ostáva do cieľa** (verzia 64, nastavenie, predvolene vypnuté): pri bodoch „Do cieľa ešte 2 pokyny.“, „Do cieľa ešte 1 pokyn.“, „Toto je posledný pokyn pred cieľom.“; voliteľne aj „Polovica trasy, do cieľa 450 m.“ a tretiny (pri trasách od 150 m). Počíta sa z bodov trasy, nie z GPS, takže pokyny sedia vždy; polovica a tretiny podľa prejdenej vzdialenosti.

- **Poznámka pri bode, a ak chcete, aj vopred** (verzia 62, upravené vo verzii 63): vaša poznámka k bodu trasy sa **pri bode povie vždy**. Navyše ju aplikácia môže povedať aj vopred, napríklad 20 m pred bodom: „Za 20 m: Odbočte pri bytovke.“ (a pri bode znova). Pre jeden bod to nastavíte počas navigácie v možnostiach bodu tlačidlom „Povedať moju poznámku aj vopred“ alebo v Upraviť trasu tlačidlom **Vopred** (aj pri poznámke z pripraveného zoznamu a pri názve bodu vlastnej trasy); napíšete počet metrov, 0 = len pri bode. Pre všetky poznámky naraz je v Nastaveniach (Čo hovorí trasa) **Moje poznámky k bodom trasy povedať aj vopred**: Nie, len pri bode (predvolené), alebo aj 10, 20, 30 či 50 m pred bodom. Nastavenie pri bode má prednosť.
- **Priechod, pred ktorým treba zahnúť** (oprava vo verzii 62, našla sa porovnaním s inými aplikáciami): keď sa pri priechode pre chodcov treba najprv otočiť (prídete po chodníku a priechod vedie doľava), pokyn to povie: „Odbočte vľavo a prejdite cez priechod pre chodcov cez ulicu S. H. Vajanského…“. Predtým povedal len „Prejdite cez priechod…“ (napríklad na Lesná 6 → G. Bethlena 30 o 90° doľava, Richman → Gondova o 71° doľava).

- **Zvukový maják** (nové vo verzii 61, nastavenie v časti Čo hovorí trasa, predvolene vypnuté, najlepšie so slúchadlami): počas navigácie trasy alebo sledovania miesta zaznie asi každú sekundu krátky tón zo smeru, kam treba ísť (k aktuálnemu bodu trasy). Keď idete priamo naň, je jasný a vysoký a znie v strede; keď je bod vľavo alebo vpravo, tón je nižší a znie z tej strany; keď je bod za vami, je hlboký. Do 20 m od bodu je častejší. Potrebuje kompas; kým hovorí hlas aplikácie, mlčí. Nápad zo Soundscape (Microsoft, dnes VoiceVista).
- **Preskúmať križovatky** (nové vo verzii 61, Rýchle akcie): nájde križovatky do 130 m (najbližšia prvá) a pri každej povie, čo z nej vychádza, kam a kde je priechod, napríklad „Križovatka Lesná, Čerešňová a chodník, 20 m, na 12 hodinách: Lesná, na 12 hodinách; Čerešňová, na 3 hodinách, s priechodom so semaforom; Lesná, na 6 hodinách; chodník, na 9 hodinách.“ Smery sú podľa toho, kam je otočený telefón (a podľa nastavenia „Ako hovoriť, kde sa miesto nachádza“: hodiny, vľavo/vpravo alebo svetové strany). Chodníky zakreslené pozdĺž ulice a vjazdy sa za križovatku nerátajú. Tlačidlo „Povedať smery znova podľa toho, kam sa teraz otočím“. Keď sú mapové servery zaneprázdnené, povie aspoň pomenované ulice (bez chodníkov a priechodov). Nápad z WalkersGuide.
- **Bod trasy počas navigácie** (nové vo verzii 61): ťuknutie na bod v Pokynoch trasy už nemení cieľ, ale otvorí jeho možnosti: **Ísť teraz k tomuto bodu**, **Pridať vlastnú poznámku** (napríklad „Odbočte pri bytovke“; povie sa, keď k bodu prídete, aj na vlastných trasách; v uloženej trase ostane aj nabudúce), **Uložiť túto trasu (aj s mojimi poznámkami)** pri trase, ktorá ešte nie je uložená, **Okolie tohto bodu**, **Uložiť tento bod ako moje miesto** a **Ďalšie možnosti** (naplánovať trasu, sledovať). Netreba tak nahrávať vlastnú trasu, keď chcete k naplánovanej len pár vlastných poznámok.
- **Číslo vášho nástupišťa** (oprava vo verzii 61): bod nástupišťa, ktorý ste si na stanici uložili („3. nástupište“), pomenuje nástupište („Ste na nástupišti: 3. nástupište.“) aj vtedy, keď ho GPS uložila až 15 m vedľa nástupišťa z mapy (predtým stačilo 6 m a inak povedala len „Ste na nástupišti.“), a aj keď ste mu dali druh Iné, ale v názve je nástupište alebo perón.
- **Porovnanie s inými smerovačmi** (verzia 61, rozšírené vo verzii 62 na 7 trás aj s pokynmi tejto aplikácie; pozri Comparing the routes with other routers nižšie): skript `tests/compare_routers.py` pošle vaše skutočné trasy do troch otvorených smerovačov nad OpenStreetMap: Valhalla (ten používa táto aplikácia), OSRM pre chodcov (ten používa openstreetmap.org) a BRouter (vie ho používať aj OsmAnd). Na krátkych trasách (Čerešňová 11 → Lesná 6, Lesná 6 → G. Bethlena 30, Vajanského → Lesná, Richman a Šafárikovo námestie → Katedra žurnalistiky) idú všetky tri tými istými chodníkmi (97–100 %), dĺžky sa líšia o 1–13 m. Na dlhšej trase Stanica Nové Zámky → Lesná 6 (2,7 km) sa líšia: s OSRM je rovnakých asi 70 %, s BRouterom len 18 %, dĺžky sú 2667–2729 m.

- **Cieľ a zabočenia** (nové vo verzii 60, z ciest na Lesnú 6):
  - ostrý ohyb chodníka (45° a viac) povie ako zabočenie, nie „Trasa zatáča“: „Zabočte doprava za roh (bez prechodu).“ Prechod cez cestu je vždy povedaný zvlášť („cez priechod pre chodcov…“);
  - keď je cieľ (dom, adresa) od konca chodníka 12–40 m, na konci chodníka povie „Cieľ je vľavo, asi 15 m od chodníka.“ a na začiatku „Na konci: Cieľ je vľavo, asi 15 m od chodníka.“ (cez trávnik ani do budovy trasu nevedie);
  - pri cieli raz povie „Blížite sa k cieľu: Lesná 6, 25 m, vľavo vpredu.“ a keď ho minieš, „Minuli ste cieľ: Lesná 6 je vľavo vzadu, 20 m.“ (namiesto všeobecného „Nie ste na trase“); cieľ sa uzná aj vtedy, keď si bol pri ňom do 12 m.

- **Hlas aplikácie je predvolene vypnutý** (verzia 59): hovorí len to, čo prečíta VoiceOver/TalkBack. Pri úplne prvom spustení sa raz opýta „Má aplikácia hovoriť aj vlastným hlasom? Ak používate VoiceOver alebo TalkBack, zvoľte Zrušiť…“ (stránka v prehliadači nevie sama zistiť, či čítačka beží). Keď si v Nastaveniach (Hlas, zvuk a vibrácie) zapneš hlas, aplikácia si to pamätá. Stránka tiež hlási čítačke svoj jazyk (slovenčina alebo angličtina), takže VoiceOver číta slovensky slovenským hlasom.
- **Vybočenie predvolene v metroch** (verzia 59), nie v stupňoch; keď si zvolíš stupne, pamätá si to. Prehliadača sa aplikácia pýta, aby jej údaje (nastavenia, jazyk, trasy, miesta) natrvalo uchoval; najistejšie je mať ju pridanú na ploche („Pridať na plochu“), vtedy ich iPhone nemaže.
- **Uložené trasy a Čo je blízko aj počas navigácie** (verzia 59): dajú sa otvoriť aj počas navigácie; keď vyberieš iný cieľ, opýta sa „Ukončiť navigáciu, ktorá teraz beží, a spustiť …?“.
- **Moje miesta zvlášť od trás** (verzia 59): v Uložených trasách sú najprv **Moje miesta** (body, napríklad Domov alebo Lesná 6, Nové Zámky – nadpis „Moje miesta (2)“), potom **Trasy**. Miesto uložené z hľadania sa volá len svojím menom, bez dátumu. Čo je blízko ukáže tvoje miesta do 150 m. (Stanice a miesta v Rýchlych akciách je iná vec: stanice s nástupišťami a bodmi.)
- **Oprava vzdialenosti k ďalšiemu pokynu** (verzia 59, z cesty S. H. Vajanského → Lesná): keď ideš vedľa čiary trasy (napríklad po chodníku na druhej strane alebo pár metrov vedľa), vzdialenosť k ďalšiemu pokynu („Trasa zatáča doprava…“) občas stúpla (64 m, potom 76 m), ako keby si sa vzďaľoval, a potom naraz klesla o 20 m. Teraz sa meria od najbližšieho bodu trasy pred tebou a pri chôdzi správnym smerom len klesá, plynulo.

- **Opravy po dni na staniciach a v Bratislave** (nové vo verzii 58):
  - **čísla nástupíšť v Nových Zámkoch**: mapa ich tam má zapísané inak (`loc_ref`), teraz ich aplikácia číta („Ste na nástupišti 2.“). Pri stanici, ktorú už máš, stlač raz znova **Doplniť z mapy** (tvoje body ostanú);
  - **tvoj bod pomenuje nástupište**: keď mapa číslo nástupišťa nepozná a ty si si naň dal bod druhu Nástupište (napríklad „Perón 3“), Kde som tu povie „Ste na nástupišti: Perón 3.“; a pri „Ste pri“ má tvoj bod prednosť pred bodom z mapy;
  - **číslo nástupišťa si nastavíš sám**: na nástupišti, ktorého číslo mapa nemá (v Nových Zámkoch 3 a 4), stlač pri stanici **Číslo nástupišťa, na ktorom stojím** a napíš napríklad 3. Odvtedy Kde som tu povie „Ste na nástupišti 3.“, aj keď stanicu znova doplníš z mapy;
  - **Kde som tu na nástupišti** povie aj schody (výťah, podchod) na tomto nástupišti („Na tomto nástupišti: Schody, vpredu vľavo, 30 m.“) a ostatné nástupištia s číslom, kde sú („Ďalšie nástupištia: 4 vpravo, 12 m; 2 vľavo, 15 m.“);
  - **príchody a odchody vlakov teraz** (pri stanici): oficiálne tabule ŽSR (aplikacie.zsr.sk/TabuleZsr) sú stále nedostupné (4. 12. 2026 server odpovedal chybou 503). Nové tlačidlo **Príchody a odchody teraz, s meškaním** otvorí stránku tej stanice na meskanievlakov.info: tabuľka príchodov a odchodov s časom, vlakom, smerom, aktuálnou polohou vlaku a meškaním, prístupná čítačke (nadpisy Príchody a Odchody). Je to neoficiálna stránka z údajov ŽSR a nástupištia ani koľaje neukazuje. Stanica sa nájde podľa názvu (Nové Zámky, Bratislava hlavná stanica, Šurany… 337 staníc); keď sa nenájde, otvorí zoznam staníc;
  - **vo výsledkoch hľadania** pri mieste s viacerými názvami („Katedra marketingovej komunikácie, Katedra porovnávacej religionistiky, Katedra žurnalistiky“) je prvý ten, ktorý hľadáš („Katedra žurnalistiky, …“);
  - **nadpisy na rýchly pohyb** (VoiceOver rotor Nadpisy, TalkBack Nadpisy): Navigácia, Rýchle akcie, Nastavenia (nadpis je zároveň tlačidlo, ktoré ich zobrazí alebo skryje) a v Nastaveniach časti Chôdza rovno; Hlas, zvuk a vibrácie; Navigácia po trase; Priechody; Čo hovorí trasa; Miesta, obrazovka a ostatné;
  - **sama sa aktualizuje**: pri každom otvorení (a keď sa aplikácia vráti do popredia) skontroluje, či je na webe novšia verzia; ak áno, povie „Je nová verzia 59, načítavam ju. Vaše údaje a nastavenia ostanú.“ a načíta ju. Nikdy nie počas navigácie, nahrávania trasy ani sledovania vlaku (až keď skončia). Jazyk, nastavenia, trasy, miesta a stanice sa pamätajú v telefóne; pri prvom spustení sa jazyk vyberie podľa jazyka telefónu;
  - **Nastavenia sa dajú zobraziť a skryť**: na hlavnej obrazovke je namiesto dlhého zoznamu len tlačidlo **Nastavenia** (VoiceOver povie „zbalené“ alebo „rozbalené“); stlačením sa zobrazia alebo skryjú a aplikácia si to pamätá;
  - **pred plánovaním vezme novú polohu**: nepoužije polohu spred pár sekúnd (z hľadania, z električky, o pár krokov späť), ale novú z GPS; keď je poloha nepresná (viac ako 10 m), povie „Spresňujem polohu, pár sekúnd. Prosím, chvíľu stojte.“ a až 8 sekúnd čaká na presnejšiu polohu; trasa potom začína z najpresnejšej. Pár metrov chyby totiž stačí, aby trasa začínala na druhej strane ulice (napríklad pri Richmane na Štúrovej viedla cez Dobrovičovu a Šafárikovo námestie namiesto rovno);
  - **upozornenie na nepresnú polohu pri plánovaní**: trasa začína tam, kde ťa vidí GPS. Keď je poloha nepresná (viac ako 20 m, napríklad medzi vysokými budovami alebo hneď po vystúpení z električky), pred trasami povie „Poloha je teraz nepresná (asi do 45 m), trasa preto môže začínať inde, než stojíte…“;
  - **krátky priechod povie, aký je krátky**: priechod bez semafora do 6 m (často len cez cyklochodník alebo z ostrovčeka zastávky na chodník, nie cez ulicu) povie „cez krátky priechod (4 m)“ namiesto „cez priechod pre chodcov“; keď sa ukáže, že vedie cez ulicu s názvom, povie ako doteraz „cez priechod pre chodcov cez ulicu …“ (napríklad od električky na Šafárikovom námestí ku Katedre žurnalistiky);
  - **záznam navigácie** (dá sa vypnúť): telefón si pamätá posledné 3 navigácie trasy – trasu, polohy z GPS, kompas a všetko, čo aplikácia povedala. Keď niečo nefunguje, v Nastaveniach stlač **Poslať alebo uložiť záznam poslednej navigácie** a súbor pošli; presne v ňom uvidím, kde si išiel a čo zaznelo. Nikam sa neposiela sám.

- **Opravy navigácie po trase podľa skúšky Čerešňová 11 → Lesná 6** (nové vo verzii 57):
  - krátke uhnutie je jeden pokyn: „Odbočte vľavo a hneď odbočte vpravo na Čerešňová, 227 m.“ (s nastavením vzdialenosti kúskov „… a po 4 m odbočte vpravo …“) namiesto dvoch pokynov za sebou;
  - pri každom bode povie aj, čo príde potom: „Odbočte vpravo na chodník, 38 m. Potom odbočte vľavo na Hradná.“, na vlastnej trase „Teraz odbočte vľavo, potom 81 m a odbočte vpravo.“ (dá sa vypnúť);
  - na začiatku plánovanej trasy najprv dĺžka, čas a strana cieľa: „452 m, asi 5 min. Na konci: Váš cieľ je vľavo. Choďte na sever, 21 m.“ (dá sa vypnúť);
  - keď ideš opačným smerom: „Idete na juh, bod je smerom na sever. Otočte sa a choďte na sever.“;
  - „Výborne, odbočili ste vpravo“ zaznie, až keď v novom smere naozaj prejdeš aspoň 5 m k ďalšiemu bodu, nie keď sa len otočíš na kraji chodníka;
  - **trasa naspäť** pri uloženej plánovanej trase dovedie až na miesto, kde si stál pri plánovaní (napríklad pred dom, nie ku garážam na najbližšom chodníku), alebo k tvojmu uloženému bodu do 30 m od neho (napríklad „Domov“), a povie, či je vľavo alebo vpravo;
  - pri plánovaní je **najkratšia trasa vždy prvá**, ostatné v obvyklom poradí;
  - pri uloženom bode (napríklad „Domov“) tlačidlo **Naplánovať trasu sem (po uliciach)**;
  - **vzdialenosť k ďalšiemu pokynu sa na obrazovke obnovuje pri každej polohe z GPS** (dá sa vypnúť): hore „48 m, Odbočte vpravo na Lesná“, a pri aktuálnom bode v Pokynoch trasy „…, aktuálny cieľ, do tohto bodu ešte 48 m“; sama sa nečíta, prečítaš si ju, keď chceš. Ako často sa mení, závisí od GPS: so zapnutými „Rýchlejšími aktualizáciami polohy“ zhruba každú sekundu (pri chôdzi asi každý 1–2 m), inak asi každé 3 s;
  - **Stanice z mapy, keď je mapová služba vyťažená:** hľadanie stanice pri tebe aj „Doplniť z mapy“ to po pár sekundách skúsia ešte raz, a stanicu pri tebe nájde v takom prípade aj cez adresnú službu;
  - **vedie pozdĺž trasy, nie šikmo cez ulicu** (dá sa vypnúť): kde mapa nemá chodník, čiara trasy ide stredom ulice (napríklad celá Čerešňová); keď si do 8 m od tejto čiary, smer je smer ulice, nie priamo k bodu v strede cesty, takže ťa nič neťahá na druhú stranu.

- **Spoľahlivejší kompas pri Štart / Stop** (oprava vo verzii 47):
  - smer sa nastaví vždy z nových údajov kompasu, ako priemer viacerých, aj keď iPhone pošle prvé údaje neskôr (predtým v takom prípade smer ostal nenastavený a vybočenie sa nehlásilo); nikdy sa nepoužije smer z predchádzajúceho spustenia;
  - každé nové vybočenie (aj hneď po „Vrátil si sa do pôvodného smeru“) sa povie hneď, nie až po 3 s;
  - nahlas a cez VoiceOver povie, keď kompas neposiela údaje, keď prestane posielať počas chôdze (a keď znova funguje), keď je nekalibrovaný (osmička), keď telefón držíš úplne inak ako pri nastavení smeru, a po návrate zo zamknutej obrazovky, ako dlho navádzanie nefungovalo;
  - pípanie a hlas aj pri prepínači ticha na boku iPhonu (nastavenie, zapnuté; Safari 17 a novší).
  - iPhone vo webovej aplikácii nevibruje (vibrácie fungujú na Androide).
- **Ignorovať kývanie ruky** (nové vo verzii 48, voliteľné, predvolene vypnuté): kompas meria, kam mieri telefón, takže keď sa ruka s telefónom zakýve, vyzerá to ako vybočenie. S týmto nastavením (0,5 s, 1 s alebo 2 s) aplikácia upozorní, až keď smer ostane vychýlený na jednu stranu po celý zvolený čas; kývanie sem a tam sa nepočíta. Skutočné vybočenie potom zaznie o ten čas neskôr. Na priechodoch platí len s políčkom „Aj na priechodoch“. Najlepšie pomôže držať telefón pevne pri hrudníku alebo v držiaku na hrudi.
- **Rovný smer.** Štart → po chvíli sa zapamätá smer, ktorým telefón mieri. Pri vybočení pípa zo strany, kam uhýbaš, vibruje (doprava jedno súvislé zabzučanie, doľava prerušované) a povie „Vybočenie vpravo, 20 stupňov“. Keď ideš dobre, tichý tik každých pár sekúnd.
  - Citlivosť v stupňoch alebo v metroch podľa GPS.
  - „Ideš dobre“ každých X metrov a štatistika po zastavení.
  - Voliteľný režim medzi prekážkami: krátke obchádzanie áut nevadí.
- **Vlastné trasy.** Nahráš trasu chôdzou. Odbočky sa zistia samy a môžeš pridávať vlastné body s poznámkou (vchod, nástupište, schody...).
  - **Názov podľa ulíc** (nové vo verzii 54, dá sa vypnúť): keď dokončíš nahrávanie, zistí z mapy, cez ktoré ulice si išiel, a ponúkne názvy, napríklad „Lesná – S. H. Vajanského – G. Bethlena“ a „Lesná 6 – G. Bethlena 30“ (odkiaľ – kam), ďalej názov podľa dátumu a Vlastný názov (už vyplnený ulicami, môžeš ho upraviť). V Uložených trasách je pri trase s vlastným názvom aj „cez Lesná, S. H. Vajanského, G. Bethlena“. Bez internetu ponúkne názov podľa dátumu a vlastný.
  - Potom ťa trasa vedie: odpočítavanie „23 m, odbočte vpravo“ (každých X metrov, alebo nové: každých 5–30 sekúnd), potvrdenie odbočky (dá sa vypnúť), cieľ.
  - **Pred každou odbočkou, priechodom alebo bodom odpočítava** (nové vo verzii 46, zapnuté, dá sa zmeniť alebo vypnúť): „10 m, odbočte vľavo.“ – „5 m.“ – „Teraz odbočte vľavo.“ Na výber je aj 10 m, 3 m a teraz; 15, 10, 5 m a teraz; 20, 10, 5, 3 m a teraz; 5, 3 m a teraz; 5, 2 m a teraz. „Teraz“ povie, keď si pri bode, tak presne, ako dovolí GPS (zvyčajne do 1 – 2 m; ak ťa GPS ukáže bokom, hneď ako sa začneš od bodu vzďaľovať), alebo 1, 2 či 3 m pred bodom. Počas odpočítavania nič iné nehovorí, aby „5 m“ a „teraz“ prišli včas. Presnosť GPS v meste je asi 3 – 5 m, takže pol metra nezaručí nič.
  - Krátke úseky do 15 m plánovaná trasa spája do jedného pokynu („… Potom odbočte vľavo …“). Nové vo verzii 49 (voliteľné, predvolene vypnuté): vzdialenosť aj ku každému takému kúsku – „Odbočte vpravo na chodník, 5 m. Potom odbočte vľavo na Lesná, 13 m. Potom odbočte vpravo na S. H. Vajanského, 102 m.“ (platí pre trasy naplánované po zapnutí).
  - Pri každom bode povie aj vzdialenosť k ďalšiemu („Vchod do parku. Teraz odbočte vľavo, potom 81 m.“) a v Pokynoch trasy je pri každom bode vzdialenosť (nové vo verzii 45).
  - **Keď odídeš z trasy**, povie to, kde je ďalší bod a ako ďaleko, a nové: ktorým smerom ideš a ktorým máš ísť („Idete na juhozápad, bod je smerom na severovýchod.“), a keď si prešiel okolo bodu, povie „Pravdepodobne ste prešli okolo bodu: …“. Kedy sa to povie, si nastavíš (automaticky alebo po 5–30 m).
  - Nové tlačidlo **Prepočítať trasu** počas navigácie: plánovanú trasu naplánuje znova od miesta, kde si; pri nahranej trase pokračuje k najbližšiemu bodu, ktorý si ešte neprešiel.
  - **Keď odídeš z trasy, sama ju prepočíta** (nové vo verzii 53, dá sa vypnúť): keď si mimo trasy aspoň 8 sekúnd, plánovanú trasu naplánuje znova od miesta, kde si, a vlastnú trasu vedie ďalej k najbližšiemu bodu; najviac raz za 45 sekúnd.
  - **Keď ideš inou cestou, ale k cieľu sa stále približuješ** (nové vo verzii 54), nevaruje „Nie ste na trase“, len povie „Idete inou cestou, prepočítavam trasu...“ a „Trasa prepočítaná.“ (pri vlastnej trase „Idete inou cestou. Pokračujem k najbližšiemu bodu trasy: …“). Keď sa vzďaľuješ aj od cieľa, varuje ako doteraz.
  - **Vibrácie pri navigácii** (nové vo verzii 54, dá sa vypnúť; na telefónoch, ktoré vedia vibrovať, teda v Android aplikácii, iPhone vo webovej aplikácii nevibruje): pred odbočkou **vľavo 1-krát, vpravo 2-krát**, pri prvom odpočítaní (napr. 10 m) krátko, pri ďalšom (5 m) dlhšie a pri „teraz“ dlho; **mimo trasy 2 dlhé**, keď ideš **opačným smerom 3 dlhé**.
  - **Keď ideš inou cestou a prídeš k neskoršiemu bodu alebo do cieľa**, pokračuje odtiaľ, v cieli povie „Cieľ. Trasa dokončená.“ (nové vo verzii 53). Len potom, čo bol odchod z trasy, takže trasa, ktorá sa vracia tou istou cestou, sa neskráti.
  - **Ťuknutie na bod v Pokynoch trasy sa najprv opýta** „Navigovať odteraz k bodu …?“ (nové vo verzii 53), aby sa cieľ nezmenil omylom dvojitým ťuknutím VoiceOveru; Zrušiť nechá navigáciu ako bola.
  - Navigácia aj späť, úprava bodov a vopred pripravené poznámky.
  - Úseky „drž rovno X metrov“, aj bez GPS (koniec potvrdíš sám, alebo odhad podľa krokov).
  - Import a export GPX.
- **Označený priechod** (nové vo verzii 47). V Rýchlych akciách stlač **Označiť priechod**:
  1. postav sa na začiatok priechodu a stlač Začiatok priechodu,
  2. prejdi priechod, najlepšie s vidiacim, telefón drž pred sebou,
  3. na druhej strane stlač Koniec priechodu a pomenuj ho.

  Aplikácia si zapamätá presný smer z kompasu (aj šikmý priechod) a dĺžku z GPS. Potom ho v Uložených trasách alebo v Čo je blízko? prejdeš oboma smermi (Prejsť / Prejsť späť):
  - hneď povie, či mieriš správne („Smer správny, choďte.“), alebo „Najprv sa otočte doľava asi o 40 stupňov“ a kým sa otáčaš, „Ešte doľava, 15 stupňov“, až kým nepovie „Smer správny, choďte.“;
  - počas prechodu hneď (do pol sekundy) povie každé vybočenie nad nastavenú hranicu (predvolene 10°), opakuje ho každé 2 s, kým trvá, a povie aj návrat; pod hranicou je ticho; režim medzi prekážkami sa na priechode nepoužije, aby nič nemeškalo;
  - voliteľne každé 2, 3 alebo 5 m potvrdí „Smer správny.“;
  - na druhej strane povie „Prešli ste priechod.“ (podľa GPS, môže to byť o pár metrov skôr alebo neskôr).
  - Aplikácia vie, kam mieri telefón; posun o 2 m do strany, keď telefón stále mieri rovno, spoľahlivo nepozná (GPS sa mýli o 3 – 5 m). Telefón preto drž stále rovnako pred sebou.
- **Moje označené priechody na každej trase** (nové vo verzii 50, voliteľné, predvolene vypnuté): keď pri navigácii akejkoľvek trasy (plánovanej aj vlastnej) prídeš k začiatku priechodu, ktorý si si označil, a trasa ide cez neho, povie „Váš označený priechod. Priechod Lesná, 12 m. …“ a navedie ťa cez neho zmeraným smerom; potom trasa pokračuje.
- **Križovatka pri priechode** (nové vo verzii 50, voliteľné, predvolene vypnuté): pokyn pri priechode na plánovanej trase povie aj najbližšiu križovatku („cez priechod pre chodcov cez ulicu S. H. Vajanského, pri križovatke G. Bethlena, Nábrežná a S. H. Vajanského“).
- **Nahlásiť do mapy** (nové vo verzii 50, tlačidlo v Rýchlych akciách): chýba priechod, chýba semafor, križovatka chýba alebo je zle, iná chyba v mape. Pošle sa ako verejná poznámka do OpenStreetMap s polohou, kde stojíš (bez tvojho mena), po potvrdení. Dobrovoľní mapovači ju môžu pridať do mapy (dni až týždne); potom to bude vedieť táto aplikácia aj iné.
- **Priechody z mapy na plánovanej trase** (experimentálne, treba zapnúť): pri každom priechode, ktorý pozná mapa, sa sám zapne rovný smer podľa tvaru priechodu v mape.
- **Na začiatku trasy** povie, kam sa otočiť („Otočte sa doľava asi o 60 stupňov“ alebo „Choďte rovno“) a potom „Smer správny, choďte.“ (nové vo verzii 47, dá sa vypnúť).
- **Rýchle akcie na hlavnej obrazovke:**
  - **Moja poloha** (ulica, číslo, mesto, najbližšia križovatka a zoznam križovatiek okolo)
  - **Kompas** (otáčaš telefónom a povie sever, severovýchod...)
  - **Uložiť toto miesto**
  - **Označiť priechod**
  - **Nahlásiť do mapy**
  - **Okolie z mapy**
  - **Hľadať miesto**
  - **Zopakovať posledné hlásenie**
  - **História hlásení**
  - **Zdieľať moju polohu**
  - **Body trasy** (počas navigácie)
- **Okolie z mapy.** Okruh 200 m až 30 km a kategórie:
  - moje body, ulice, križovatky, všetko
  - jedlo, potraviny, obchody, zastávky MHD
  - priechody pre chodcov
  - zdravotníctvo, lekárne
  - školy, banky, pošta a úrady, toalety, ubytovanie
  - kultúra, parky a šport
  - schody a prekážky
  
  Výsledky idú od najbližšieho, každý s menom, druhom, vzdialenosťou a smerom.
- **Miesta bez názvu** (nové vo verzii 43, treba zapnúť v Nastaveniach, len Slovensko). Z vlastných mapových dát aplikácie do 2 km:
  - priechody pre chodcov (so semaforom alebo bez), priechody cez koľaje
  - schody, stĺpiky
  - zastávky, lekárne a obchody bez názvu, lavičky, ihriská a ďalšie
- **Čo sa dá s každým miestom:**
  - navigovať priamo (smer a vzdialenosť)
  - naplánovať pešiu trasu po uliciach (skúšobné): vždy sa ukáže všetkých šesť druhov - po pomenovaných uliciach, po chodníkoch, najkratšia a nové vo verzii 45: bez schodov, najmenej semaforov, najmenej odbočiek. Keď sú dve rovnaké, povie to. Každá povie dĺžku, počet pokynov, priechodov a semaforov. Pokyny majú názvy ulíc, priechody (aj či majú semafor), stĺpiky a brány na ceste
  - plánovanú trasu **uložiť medzi moje trasy** (nové vo verzii 44): potom je v Uložených trasách, ku každému bodu sa dá pridať vlastná poznámka (povie sa pri príchode k bodu), body sa dajú zmazať a trasa sa dá navigovať znova aj späť
  - sledovať miesto (priebežne hovorí, ako je ďaleko a kde)
  - uložiť ho
  - otvoriť spojenie MHD v Google Mapách
- **Stanice a miesta** (nové vo verzii 55, tlačidlo v Rýchlych akciách): vlastná databáza miest, napríklad „Stanica Nové Zámky“ alebo „Stanica Bratislava hlavná“.
  - Každé miesto má názov, popis (napríklad ako sa ide z haly na nástupištia) a body: vchod, dvere na nástupištia, schody, podchod, výťah, nástupište, pokladňa, iné, každý s vlastnou poznámkou. Bod pridáš tam, kde stojíš.
  - **Doplniť z mapy:** nástupištia (s číslom, ak ho mapa má), očíslované koľaje, schody a výťahy z OpenStreetMap do 600 m. Tvoje body ostanú.
  - **Kde som tu:** pri ktorom bode si a kde sú najbližšie schody, podchod, výťah, nástupište, dvere a vchod.
  - **Poznámky ku koľajam**, napríklad „Od Bratislavy vystupovať vľavo“.
  - **Vo vlaku: sledovať zastavenie** a **Na ktorú stranu vystúpiť:** počas jazdy aplikácia z GPS vie smer jazdy. Keď vlak zastane pri stanici, povie „Vlak zastal…“ a opýta sa, na ktorej koľaji (počuješ ju v hlásení). Z mapy zistí, na ktorej strane koľaje je nástupište, a povie „Vystupujte vľavo v smere jazdy.“; podľa kompasu aj či je to vľavo alebo vpravo od teba, tvoju poznámku ku koľaji a najbližšie schody vpredu alebo vzadu. Bez čísla koľaje to odhadne z GPS, len keď je odpoveď jednoznačná („Pravdepodobne: …“), inak povie, že to nevie s istotou. Skúšobné: závisí od GPS vo vlaku a od toho, ako dobre mapa pozná nástupištia.
  - **Stanica z mapy jedným ťuknutím** (nové vo verzii 56): keď otvoríš Stanice a miesta pri železničnej stanici alebo zastávke (do 1 km), ponúkne „Stanica z mapy: Šurany, 120 m“ a vytvorí ju aj s nástupišťami, koľajami, schodmi, výťahmi, staničnou budovou a jej vchodmi. **Nová stanica podľa názvu** (napríklad „Bratislava hlavna“, aj bez dĺžňov) si pripravíš vopred z domu.
  - **Hala a nástupištia** (nové vo verzii 56): Kde som tu povie „Ste v staničnej budove. Nástupištia: vpredu vľavo, 25 m.“, na nástupišti „Ste na nástupišti 2.“ (číslo, ak ho mapa má) a kde je staničná budova. Čo mapa nevie, doplníš bodmi a poznámkami.
  - **Vlaky** (nové vo verzii 56): pri stanici tlačidlo **Kde je vlak podľa čísla (ŽSR)** (oficiálna stránka Pohyb vlaku na tis.zsr.sk: poloha a meškanie vlaku podľa jeho čísla) a **vlastný odkaz na príchody a odchody** tej stanice, ktorý si nastavíš. Tlačidlo **Informačné tabule: príchody a odchody (ŽSR)** otvorí oficiálnu aplikáciu [aplikacie.zsr.sk/TabuleZsr](https://aplikacie.zsr.sk/TabuleZsr/) (odkazuje na ňu aj vlaky.sk): zoznam staníc a pri stanici tabuľka s časom, vlakom, cieľom, nástupišťom, koľajou a meškaním, prístupná čítačke obrazovky (podľa [článku Jána Podolinského na Blind Revue](https://blindrevue.sk/informacne-tabule-o-prichodoch-a-odchodoch-vlakov-zsr-aj-pre-nevidiacich/)). Podľa poznámky v článku z 25. 5. 2026 je služba teraz nedostupná a 29. 11. 2026 server odpovedal „nedostupné“; keď ju ŽSR znova spustia, tlačidlo bude fungovať.
  - Keď mapa pozná číslo nástupišťa (napríklad v Bratislave hlavnej stanici 1 až 6), povie ho aj pri výstupe: „Vystupujte vľavo v smere jazdy. Nástupište 3.“
  - **Exportovať / Importovať** miesto ako súbor, takže si ho môžete posielať.
- **Zdieľané stanice a trasy** (nové vo verzii 55, v Staniciach a miestach aj v Uložených trasách): zoznam staníc, miest a trás, ktoré používatelia poslali a ktoré sú po kontrole zverejnené na webe aplikácie (`data/shared/`). Jedným ťuknutím sa stiahnu aj s bodmi a poznámkami; znova stiahnuté nahradia staršiu verziu (aplikácia sa najprv opýta). Vlastnú stanicu alebo trasu zdieľaš tak, že ju exportuješ (pri trase nové tlačidlo **Zdieľať trasu (súbor)**, uloží ju aj s poznámkami) a súbor pošleš správcovi aplikácie. Poznámky sú verejné, nepíš do nich nič osobné.
- **Čo je blízko? (napr. na stanici).** Označ si body ako „Nástupište 3“, „Schody západ“, „Vchod do haly“. Keď stlačíš Čo je blízko?, povie, pri ktorom bode si („Ste pri: Nástupište 3, 3 m.“) a kde sú tvoje najbližšie schody, vchod, východ, výťah a nástupište, so vzdialenosťou a smerom (nové vo verzii 45, dá sa vypnúť). Funguje vonku, kde je GPS.
- **Po spustení navigácie trasy** sa kurzor čítačky presunie na aktuálny bod v Pokynoch trasy a ostáva na aktuálnom bode, keď sa posúva (nové vo verzii 44, dá sa vypnúť v Nastaveniach).
- **Na každej obrazovke** je tlačidlo Späť, na hlbších aj Hlavná obrazovka.
- **Bez dotyku:**
  - odkaz s `?go=1` (napr. v Skratkách) spustí rovný smer hneď
  - voliteľne aj automatický štart po otvorení
  - voliteľne vypnutie pri odchode z aplikácie a zapnutie po návrate

**Aplikácia pre Android** (verzia 1.3):

- **má v sebe celú webovú aplikáciu** (nové vo verzii 1.2): Moja poloha, Rýchle akcie, Monitorovanie miest, Čo je blízko, hľadanie, Uložené trasy, plánovanie trás, Nastavenia, všetko ako na iPhone; novinky webu sú v nej hneď, bez novej APK
- **rovný smer spustený v nej beží v Android aplikácii**, takže funguje aj so zamknutou obrazovkou a telefónom vo vrecku, s vibráciami; nastavenia (stupne/metre, citlivosť, hlas, zvuky, vibrácie, „Ideš dobre“, jazyk) sa berú z webovej časti
- hlas, vibrácie, zdieľanie polohy a uloženie GPX idú cez Android aplikáciu
- **navigácia po trase funguje aj so zamknutou obrazovkou** (nové vo verzii 1.3): GPS a kompas jej dáva Android aplikácia, pokyny hovorí hlasom telefónu, pípa a vibruje; v upozornení na zamknutej obrazovke je stav trasy a Stop
- tlačidlo **Android aplikácia: jednoduchá obrazovka a aktualizácie** dole pri jazyku otvorí pôvodnú jednoduchú obrazovku:
- veľké tlačidlo **Štart / Stop**, **Nastaviť smer** a **Nastavenia**
- vybočenie v **stupňoch** (len kompas, funguje aj vnútri) alebo v **metroch** (nové vo verzii 1.1: kompas a prejdená vzdialenosť z GPS, vonku); kým GPS nie je, vedie podľa stupňov a povie to
- v nastaveniach: merať vybočenie v stupňoch alebo metroch, povolená odchýlka v stupňoch a v metroch, zvuky, vibrácie, hlas, „Ideš dobre“, jazyk (podľa telefónu, slovenčina, angličtina) a automatické aktualizácie
- Stop a Nastaviť smer sú aj v upozornení na zamknutej obrazovke
- **sama sa aktualizuje** (nové vo verzii 1.1): po otvorení pozrie, či je nová verzia, a ponúkne ju nainštalovať

**Čo ešte nie je overené na skutočnom telefóne:** pozri [Testing status](#testing-status).

## Web app
### Getting started
- Open https://matusbob.github.io/direction-assistant/ in Safari (iPhone) or Chrome (Android). The compass and motion sensors need HTTPS, so use this link.
- When asked, allow motion and orientation (for the compass) and location (for GPS).
- Add it to the home screen (Safari: Share → Add to Home Screen) and use that icon as your main way in. See [Updates, offline use and storage](#updates-offline-use-and-storage).
- New to the sounds? Use **Try at home (no walking needed)** to learn the beeps, vibrations and voice messages without walking outside.
- Main screen order:
  1. Start / Set Direction.
  2. Route instructions, shown during route navigation.
  3. Quick actions.
  4. Saved routes, What's nearby?, Try at home.
  5. Settings.
  6. Back to the top of the screen.

### Straight-line walking
- **Start:** the app takes the direction the phone points to and guides you along it. **Set Direction** takes a new direction at any time.
- **Drift warnings**, by audio, vibration and voice, either in degrees or in real meters measured by GPS:
  - Sound comes from the side you're drifting to.
  - Vibration says which way by feel: drifting right is one continuous buzz, drifting left is an on-off pulse. Both get longer or faster the more you drift.
  - The voice says, for example, "Drift right, 20 degrees".
- **On track:** a distinct, quiet confirmation tick plays every couple of seconds, so silence never has to mean "did this stop working?". A separate quiet warning tick plays once you're within 70 % of your limit, before you actually cross it.
- **Optional:** "Doing good" every X meters, and statistics when you stop.
- **How the compass is read** (version 47 fixes, after a real walk where a drift wasn't said):
  - Start takes the direction from compass readings that come after the press: the average of the last readings once there are at least 5 (from about 1.2 s). If the iPhone sends its first reading later (common right after allowing motion, or with an uncalibrated compass), the direction is set and said as soon as readings come. Before, it said "Waiting for compass..." once and then never set the direction, so no drift was ever said. A direction from the previous run is never used. Set Direction without fresh readings waits for them in the same way, without warning against the old direction meanwhile.
  - Every new drift, or a change of side, is said at once (before, a drift within 3 s of the last message, for example right after "Back on track", was only beeped). A lasting drift is repeated every 3 s (every 2 s on a crossing).
  - Said aloud and through the screen reader: no compass readings within 3 s of Start (check motion and orientation in Settings, Safari); the compass stopping for 2 s while guiding, and coming back; an uncalibrated compass (iPhone accuracy negative or over 30 degrees: move the phone in a figure-8); holding the phone very differently from when the direction was set (tilted more than 45 degrees, e.g. flat to upright: press Set Direction); and, back from a locked screen or another app, for how many seconds guidance wasn't working.
  - Beeps and speech also with the iPhone's side switch on silent (setting, on; uses the audio session of Safari 17 and newer, so other audio may pause).
  - iPhone web apps cannot vibrate at all (Apple doesn't allow it); vibrations work on Android only.
- **Ignore the hand swinging** (version 48, optional, off by default): the compass measures where the phone points, so a hand swinging with the phone looks like a drift. With this set to 0.5, 1 or 2 seconds, a drift counts only once the direction has stayed off to the same side for that whole time; swinging back and forth never adds up, and there are no beeps or vibrations for it. A real drift is then said that much later. On crossings it applies only with "Also on crossings" (otherwise a drift on a crossing is always said at once). Holding the phone firmly against the chest, or in a chest holder, helps the most.
- **Weak GPS:** fixes with poor accuracy (over 20 m, common in parking lots, under cover or near large metal objects) are rejected. If that lasts 15 seconds or more while meters mode or route navigation needs GPS distance, the app says so out loud, in an accessible announcement and on screen, instead of sitting silently.
- **Compass check:** if the heading readings jump erratically, the app suggests recalibrating with a figure-8 motion.
- **Obstacle mode** (optional, off by default): for places where you have to weave around things, such as a parking lot full of cars or a crowd.
  - Short sidesteps no longer set off drift alerts. The app warns only once your direction has stayed off for longer than a duration you choose (2–10 s, default 5 s).
  - That catches the real risk in those places: slowly losing your bearing after many detours. Zigzagging that evens out to straight stays silent.
  - It uses the median of recent headings, so one sharp, brief sidestep can't push it over the threshold. Facing backwards always counts as a hard drift.
  - It works wherever drift correction runs. The cane still does the obstacle-avoiding; this only keeps you heading the right way overall.

### Your own routes
- (version 59) **Saved routes** lists **My places** first (a saved point: home, a stop...; heading "My places (2)"), then **Routes**. A place saved from the search keeps its own name, without the date.
- **Record a route** by just walking.
  - **Named by its streets** (version 54, setting, on by default): when you finish, it finds the streets you walked along from the routing service's map (an unnamed sidewalk or path of 40 m or more takes the name of the street beside it, from the address service; streets under 20 m are left out) and offers names: the streets in order ("Lesná – S. H. Vajanského – G. Bethlena", with "…" for more than four), from – to by the addresses of the start and the end ("Lesná 6 – G. Bethlena 30"), the usual name by date, and **My own name**, already filled in with the streets. Closing the list without choosing asks for the name as before, so the route isn't lost. The streets are saved with the route; Saved routes says them after a name of your own ("Do práce (5), cez Lesná, S. H. Vajanského, G. Bethlena"). Without internet: the name by date and your own name.
  - Turns are detected from your GPS track. Optional live voice feedback while you walk: "Straight, 15 m... 30 m... You turned right...".
  - At any point you can also mark a named point: entrance, platform, stairs, obstacle, or a custom note. It is merged into the route in the right place. "Custom name..." is the first option, so writing your own note takes one swipe.
- **Navigate a route** with turn-by-turn guidance:
  - A distance countdown to the next point at your chosen interval ("23 m, turn right" ... "now turn right"): every so many meters (the "Meters distance" slider), or every 5, 10, 15, 20 or 30 seconds (setting), which keeps telling you even while you stand still.
  - **Counting down to each point** (setting, on by default since version 46): before each turn, crossing or point "10 m, turn left." - "5 m." - "Now turn left." (planned routes: "Now." and the instruction). Choose 10/5, 10/3, 15/10/5, 20/10/5/3, 5/3 or 5/2 m, or Off (as before: "now" about 10 m before the point). "Now" is said when you are at the point, as close as GPS can tell: the app takes one position a second, says it a moment early at walking pace (about 1 m), and if GPS never shows you right at the point it says it as soon as you start moving away from it. It can also be said 1, 2 or 3 m before the point. Within the countdown nothing else is said, so the cues come on time. Phone GPS is usually 3-5 m off in a city, so this is as precise as the phone allows, not to half a meter.
  - At each point it also says how far the next one is ("Park entrance. Now turn left, then 81 m."; setting, on by default), and the Route instructions list shows that distance at every point.
  - **Vibrations** (version 54, setting, on by default; on phones that can vibrate, so in the Android app, not in an iPhone web app): before a turn, **left 1 pulse, right 2 pulses**: short (120 ms) at the first countdown cue, longer (250 ms) at the next, long (450 ms) at "now", instead of the usual arrival buzz. **Off the route: 2 long** pulses, **walking the opposite way** (135 degrees or more from where you should go): **3 long**.
  - A spoken confirmation once you've actually turned ("Great, you turned left"; setting, on by default), and a chime and vibration on arrival.
  - **Leaving the route:** a spoken warning with its own descending tone and vibration, and "Back on the route" with its own ascending tone when you recover. Straying off the route is never silent, even with speech and vibration both off.
  - The distance to the next point follows your real distance in either direction, so doubling back still reads sensibly.
  - The fine heading beeps from straight-line mode are off by default during route navigation, so they don't talk over the instructions. A setting turns them on.
- **Straight-hold segments:** while recording, mark a stretch as "hold a straight line for X meters". During navigation the app locks onto your heading there, corrects drift for exactly that distance, then hands back to point-to-point navigation. There are two GPS-free variants, meant for indoor station halls, corridors and other places without GPS:
  - **"Straight, I'll confirm the end myself":** the app holds your heading from the compass alone, and you press **Done with this stretch** at the end. This is the dependable choice.
  - **"Straight, estimate by steps"** (experimental): the app counts your footsteps and multiplies by a step length you set. It is less certain, because errors add up, and it is labelled experimental everywhere it appears.
- **Navigate back** follows a saved route in reverse. Record home → restaurant once and use the same route to get back.
- **Pause / Resume** during navigation, and an optional total distance to the destination.
- **Edit a route:** rename or delete individual points without recording the route again.
- **Prepared notes:**
  - Write your instructions in advance in any notes app and paste them into "Prepare a list of notes", one per line.
  - While recording, **Next note** attaches the next one to your position. The button says which note comes next and how many are left.
  - Or record hands-free, and afterwards press **From list** at each point in Edit route.
- **Notes only** (optional): skip the automatic distance countdown and rely on your own point notes. Off-route warnings, turn confirmations and the arrival note still work.
- **Marked crossings** (version 47): **Mark a crossing** in Quick actions. Stand at the start of the crossing and press Start of the crossing, walk across (best with someone sighted) holding the phone in front of you, and press End of the crossing on the other side; then name it. The app keeps the exact direction from the compass while you walked (so a slanting crossing is fine) and the length from GPS (if GPS puts the ends closer than 4 m, the direction is kept and the length set to 8 m, and it says so). In Saved routes the crossing has **Cross** and **Cross back**; What's nearby? lists it from its nearer end and names your nearest crossing. Crossing it:
  - At once it says whether the phone points the right way ("Direction right, go."), or "First turn left by about 40 degrees, then go." and, while you turn, "More to the left, 15 degrees." until "Direction right, go." If you started far from the crossing it says how far you seem to be.
  - While crossing, every drift over the crossing's own limit ("On a crossing, warn when I drift by more than", 5-20 degrees, default 10) is said and vibrated at once (in the tests within 0.1 s), repeated every 2 s while it lasts, and coming back is said too; a new drift right after coming back, or a change of side, is said at once as well. Under the limit nothing is said. Obstacle mode never delays warnings on a crossing.
  - Optionally "Direction right." every 2, 3 or 5 m ("While crossing, confirm direction right").
  - On the other side: "You have crossed." (from GPS, so it can come a few meters early or late).
  - The app knows where the phone points, at once; a sideways shift of 2 m while the phone still points straight cannot be told reliably (GPS is 3-5 m off). Keep the phone in front of you the same way.
- **Save a point here:** save your current position with a label in one step. Every saved point remembers its **address**.
- **What's nearby?** lists your saved points within about 150 m, closest first, each with its direction. Press one to navigate to it.
  - **At a station** (setting, on by default): it first says which of your points you are at ("You are at: Platform 3, 3 m"), then where your nearest stairs, entrance, exit, lift and platform are ("Nearest stairs: West stairs, 20 m, to the west."). Kinds are recognised by a word in the point's name (Slovak or English: schody/stairs, vchod/entrance, východ/exit, výťah/lift, nástupište/platform). Mark each platform, its stairs and entrances once; GPS works outside on the platforms, not inside the hall.
- **Import and export routes as GPX**, for other GPS apps or as a backup.

### Quick actions
Shown on the main screen; a setting hides them. "Where am I?" and "Repeat" are on the recording screen too.

- **My location**:
  - **The button's label is the live line**, for example "My location: street, number, city. Intersection X and Y, 30 m.", plus "Saved point: Entrance, 12 m" when one of your points is within 50 m.
    - It fills in from the GPS the app is already using while you walk, navigate or record. It looks up again after you've moved 25 m, at most every 15 s, and it never announces itself.
  - **Pressing it opens the My location screen**, which reads out:
    - the address
    - the nearest intersection and where it is from you
    - which way you're facing, the GPS accuracy and the nearest saved point
  - **The screen also has:**
    - **Read the nearest address**, to hear it again
    - a list of **intersections nearby**, up to 8 within 200 m, each with distance and direction (press one to navigate to it, track it or save it)
    - **Share my location** and **Save this place**
  - **Timing:**
    - The address comes first, usually within 2 seconds.
    - Intersections come from the routing service's street data, usually within a second. If they arrive later, they are said as a follow-up.
    - While waiting, the app says what it is waiting for, for example "Still waiting for the position - if the phone is asking whether to allow location, allow it".
    - If precise GPS takes more than 4 seconds, a rougher network position is used and its accuracy is read out.
- **Compass:** a toggle. Turn the phone and it says North, North-east, East... It speaks only once you've stopped on a direction, and it doesn't flip-flop on the edge between two directions.
- **Save this place:** saves where you're standing as one of your points, at any time, including while walking or navigating.
- **Places nearby (map):** see [Places nearby](#places-nearby).
- **Search for a place:** see [Search](#search).
- **Repeat last announcement** and **Announcement history.**
  - The last 100 announcements are kept, newest first, each as its own heading, so the VoiceOver rotor set to Headings steps through them.
- **Share my location:** opens the share sheet with a map link and the address.
  - If the position has to be looked up first, iOS doesn't allow the share sheet that late after the tap. The app then says "Location found - press again", and the second press shares at once.
  - Without a share sheet, the link is copied to the clipboard.
- **Route points** (only during route navigation): every point of the route with its distance from you, which one is the current target and which are passed. You can pick a different point as the target, for example if GPS skipped one.
- **Recalculate the route** (only during route navigation), for when you got lost or the guidance goes round in circles: a planned route is planned again from where you are, of the same kind (your notes on a saved route stay in Saved routes); a recorded route goes on to its nearest point you haven't passed yet ("Going on to the nearest point of the route: Bench, 16 m, ahead to the left").
  - **By itself** (version 53, setting, on by default): after 8 seconds off the route it does the same, at most every 45 seconds.
  - **Another way, but closer and closer to the destination** (version 54): with recalculating by itself on, leaving the route while you've come 5 m or more nearer the destination over the last 15 m walked isn't warned about; when it recalculates it says "You're going another way, recalculating the route..." and "Route recalculated." (a recorded route: "You're going another way. Going on to the nearest point of the route: ..."). Moving away from the destination as well, the warning comes as before.
  - **Another way to a later point** (version 53): once you've been off the route, reaching any later point of it (within 10 m) goes on from there, and reaching the destination ends the route as usual. Not while you're following the route, so a route that comes back the same way isn't cut short.
- **Stop tracking:** appears while you track a place.

### Stations and places (version 55)
**Stations and places** in Quick actions is your own database of places, for example "Nové Zámky station" or "Bratislava main station". The places are kept on the phone (like saved routes) and can be exported and imported as a file.
- **A station of the map near you** (version 56): opening Stations and places within 1 km of a railway station or halt of the map that isn't one of your places yet offers "Station from the map: Šurany, 120 m"; one press makes it a place named like the station, at the station, and fills it in from the map.
- **New station by its name** (version 56): the station is looked up with the address service ("železničná stanica <name>", so it's found with or without accents; then the map itself by the words of the name), for example to prepare Bratislava hlavná stanica at home. Several found: you choose.
- **New place here:** a name and a description (how to get from the hall to the platforms, say), at your position.
- **Points** of a place: entrance, door to the platforms, stairs, underpass, lift, platform, ticket office or other, each with its own name and note, added where you stand. The list is nearest first, with distance and direction. A point can guide you there (as tracking a place), have its note edited, be renamed or deleted.
- **Fill in from the map:** platforms (with their number when the map has one), numbered tracks (`railway:track_ref`), stairs, lifts, and (version 56) the station building (`building=train_station`) with its entrances, from OpenStreetMap within 600 m. The map's points are replaced when filled in again; your own points stay.
- **Your platform number** (version 58): **Number of the platform I'm standing on** asks for the number of the map's platform you're on (or within 12 m of) and keeps it with that platform (also when filled in from the map again: the same platform within 15 m), so where am I says "You are on platform 3." On a platform, where am I also says the stairs, lift or underpass on it ("On this platform: Stairs (map), ahead on the left, 30 m.", not repeated as the nearest) and the other numbered platforms within 200 m, nearest first ("Other platforms: 4 on the right, 12 m; 2 on the left, 15 m.").
- **Platform numbers** (version 58): besides `ref` and `local_ref`, the map's `loc_ref` (used at Nové Zámky), `platform_ref` and `railway:platform:ref`. A station filled in before needs **Fill in from the map** once more. On a platform without a number, your own Platform point on it (or within 6 m of it) names it: "You are on a platform: Perón 3." Your own point within 15 m is said as "You are at" before a point of the map.
- **Where am I here:** (version 56) in the station building ("You are in the station building.") or on a platform ("You are on platform 2." when the map knows its number), where the nearest platform is ("Platforms: ahead on the left, 25 m.") and where the station building is, from their outlines on the map; then the point you're at (within 15 m) with its note, and the nearest stairs, underpass, lift, platform, door and entrance with distance and direction. It takes a GPS fix from that moment.
- **Arrivals and departures now** (version 58): **Arrivals and departures now, with delays** opens the station's page on meskanievlakov.info (unofficial, from ŽSR's data; time, train, direction, where the train is now and its delay, with Arrivals and Departures headings; no platforms or tracks). The station is found by the place's name among the site's 337 stations (accents, "Stanica" and "hlavná stanica" / "hl. st." don't matter); otherwise the button opens the site's list of stations. ŽSR's own board app still answered with an error on 4 December 2026.
- **Trains** (version 56): **Where is a train, by its number (ŽSR)** opens the official "Pohyb vlaku" page (tis.zsr.sk: a train's position and delay by its number) in the browser; **Arrivals and departures (your link)** opens a page you set for that station (an https address). **Information boards: arrivals and departures (ŽSR)** opens ŽSR's official board app, https://aplikacie.zsr.sk/TabuleZsr/ (also linked from vlaky.sk): a list of stations, and for a station a table with time, train, destination, platform, track and delay that works with a screen reader (described in a Blind Revue article by Ján Podolinský). A note on that article from 25 May 2026 says the service is unavailable for now, and on 29 November 2026 the server answered "Service Unavailable"; once ŽSR runs it again, the button works. The station is chosen in the app (no address for one station was found).
- **Notes on tracks:** one note per track number, said when you get off at that track ("from Bratislava, get off on the left").
- **In the train: watch for the stop** (Android app: also with the screen locked) and **Which side to get off:**
  - While the train moves, the direction of travel comes from GPS (at least 12 m in 4 s).
  - When it has stood still for 4 s within 1.5 km of the place, it says "The train has stopped at ..." and asks for the track: the nearest tracks by GPS, "I don't know, guess from GPS", or another number.
  - With the track: the platform side is taken from the map (platform outlines within 15 m of the track and 40 m along it, and your own platform points), seen in the direction of travel: "Get off on the left in the direction of travel." If the compass shows which way you face: "...so that's on your left." Then your note on that track and the nearest stairs, underpass or lift, ahead or behind.
  - Without the track, from GPS: only when every track within 8 m of the nearest gives the same side ("Probably: ..."); otherwise "I can't tell for sure from GPS: on track 3 left, on track 2 right." Neighbouring tracks are about 4.5 m apart and GPS in a train is often off by 10 m or more, so the announced track is what to rely on.
- **Export / Import** a place as a `.json` file (the Android app asks where to save it).
- When the map knows the platform's number (Bratislava hlavná stanica: 1 to 6; Nové Zámky: not yet), getting off says it too: "Get off on the left in the direction of travel. Platform 3." Your own platform point counts as a platform as well, and its name is said.

### Shared stations and routes (version 55)
- **Shared stations and routes (download)**, in Stations and places and in Saved routes: the list in `data/shared/index.json` on this site, with what each item is and when it was updated. Pressing one downloads it into your places or your saved routes with all its points and notes; downloading it again replaces your copy after asking.
- **To share your own:** export it (a place: Export (file); a route: the new **Share the route (file)** button, which keeps every point, note and kind, unlike GPX) and send the file to the app's maintainer. After a check it is added to `data/shared/` (an `items` entry: `type` place or route, `file`, `name`, `desc`, `updated`). The notes are public.
- **Import a route** in Saved routes now takes a GPX file or a shared route file.

### Places nearby
- **Choose how far to look:** 200 m, 500 m, 1, 2, 5, 10 or 30 km. The choice is remembered.
- **Categories:**
  - My saved points
  - **Streets and roads:** every named street around you, with the distance and direction to its nearest point
  - **Intersections:** every place where differently named streets meet
  - **Everything nearby:** places of every kind together with the streets and intersections, with the counts read out
  - Food and drink, Groceries, Shops
  - Public transport stops and stations
  - Pedestrian crossings
  - Health care, Pharmacies
  - Schools and universities, Banks and cash machines, Post office and authorities, Toilets, Accommodation
  - Culture and sights
  - **Steps and obstacles** (only with the own map data on)
  - Parks and sport
- **How results are listed:** nearest first, as "name, kind, distance, direction".
  - They come 60 at a time, with a **Show more** button at the end, so nothing is cut off silently.
  - Stops include their platform letter.
  - Crossings say whether they have traffic lights, a sound signal, tactile paving or a refuge island, when the map knows.
  - If nothing is in range, the app looks further out by itself (up to 30 km) and says how far it had to look.
- **Where the data comes from:**
  - Named places come from Photon: fast and dependable, the 50 nearest of each kind within the radius. "Everything nearby" asks in four groups, so up to about 200.
  - Streets and intersections come from the routing service (Valhalla), up to 1 km (500 m inside Everything nearby). Named service roads and pedestrian streets are added from Photon, with an approximate position.
  - Pedestrian crossings and toilets, and extra details of a place you open (opening hours, platform, lines), come from the detailed Overpass servers.
    - Four servers are used, starting with the one that answered last. If one hasn't answered within 3.5 s, the next is asked as well.
    - If none answers, the app says so and offers Refresh.
  - These limits are said out loud whenever they apply.
- **Places without a name, from the app's own map data** (setting, off by default; Slovakia only):
  - **Why:** most things around you are on the map without a name, and the map services list only named places. Around Lesná 6 in Nové Zámky only 11 of the 80 mapped objects within 500 m have a name.
  - **What it adds**, from the app's own copy of OpenStreetMap:
    - pedestrian crossings, with traffic lights, sound signal and tactile paving when mapped
    - crossings over tracks, level crossings, traffic lights
    - steps (number of steps, handrail), bollards and barriers on paths
    - bus and tram stops
    - unnamed shops, pharmacies, cafés and other places
    - benches, recycling containers, playgrounds, wayside crosses and shrines, defibrillators
    - named places the services miss: sports clubs, speech therapists, an observatory...
  - **Range:** up to 2 km. The app says so when the radius is bigger. Places already in the list are not repeated.
  - **With the setting off:** Pedestrian crossings and Toilets still use this data when the Overpass servers don't answer, instead of only reporting a failure.
  - **Data:** taken from OpenStreetMap on 15 November 2026 and not updated by itself.
- **What you can do with any place** (from Places nearby, Search, My location or an intersection):
  - see its details: kind, address, platform, lines, opening hours as written on the map, distance and direction
  - **Navigate straight to it**, by direction and distance, like one of your own points
  - **Plan a walking route along streets** (experimental, see below)
  - **Track this place**
  - **Save to my points**
  - **Open public transport directions in Google Maps**
- **Track this place:** the app keeps telling you how far the place is and which way as you move.
  - Updates come every 10 m within 100 m, every 25 m within 500 m, and less often further away. Within 15 m it says "You are at ...".
  - It runs alongside walking or navigating.
- **How directions to places are said** (setting):
  - left / right / ahead / behind (the default)
  - clock face ("at 2 o'clock")
  - compass directions ("to the north-east")
  
  Left/right and clock need the compass. If the phone doesn't allow it, compass directions are used.

### Search
- Type a name or an address, such as "Hlavná stanica" or "Obchodná 10 Bratislava". Results favour your surroundings and are listed nearest first.
- If the first search service (Nominatim) fails or finds nothing, a second one (Photon) is tried. It is more forgiving with spelling.
- A general word such as "zastávka", "lekáreň", "bankomat", "wc" or "priechod" lists the nearest ones of that kind instead.
- It works without a location too, just without distances.
- A place the map gives several names at once ("Katedra marketingovej komunikácie, Katedra porovnávacej religionistiky, Katedra žurnalistiky") is listed with the name you looked for first (version 58; accents don't matter).

### Walking routes along streets (experimental)
- **Planning:** from any place, **Plan a walking route along streets** asks the Valhalla routing service (OpenStreetMap data) for a pedestrian route from where you are.
- **All six kinds of route are always listed**, each with its length, time, number of instructions, pedestrian crossings and traffic lights. When two kinds turn out to be the same path, the later one says so ("Shortest route: same route as Along footpaths, 425 m...") and opens the same route. A kind that couldn't be loaded says so.
  1. **Along named streets.** This comes first, because street names give far more to orient by: "turn left onto Lesná, then right onto S. H. Vajanského".
  2. **Along footpaths**, the map's default (the router is also asked for up to two alternative routes).
  3. **The shortest.**
  4. **Without steps:** steps are avoided wherever possible; the summary says "no steps", or how many flights remain.
  5. **Fewest traffic lights:** of all routes found (no more than 1.6 times as long as the shortest), the one with the fewest traffic lights. If the map doesn't say where the lights are, it says it can't tell.
  6. **Fewest turns:** of the same routes, the one with the fewest instructions.
- **A new, more precise position first** (version 58): planning takes a new fix (not one from a few seconds ago, from the search or the tram); when the position is off by more than 10 m, planning says "Getting a more precise position, a few seconds. Please stand still." and waits up to 8 s for a better fix (it goes on as soon as one is within 10 m), then plans from the best one. A few meters can put the start on the other side of the street.
- **An imprecise position** (version 58): when the position the route starts from is off by more than 20 m, the plan says so before the routes ("Your position is not precise now (within about 45 m), so the route may start somewhere other than where you stand...").
- **The shortest first** (version 57): the kind with the shortest route is listed (and said) first; the others keep the order above.
- **A saved point** (a route with one point, for example "Domov") has **Plan a route here (along streets)** in Saved routes (version 57).
- **Navigate back along a saved planned route** (version 57): a planned route starts on the nearest path, often 15-20 m from where you stood (your door). Going back, the route ends where you stood when you planned it, or at your own saved point within 30 m of it (by its name), and says which side it is on ("The destination is on the left."). The end of the path becomes a silent way point.
- **Before you start**, opening a variant shows every instruction with its distance, with **Start navigation** and **Save to my routes**.
- **Save to my routes** keeps the route in Saved routes (named "Route to ..., along named streets - date"). It waits until the street names are filled in. There, **Edit** lists its points (the silent way points that only carry the route's shape are left out):
  - each instruction point has a **Note** button: your own note is said right after the instruction when you reach that point, and is shown in the instructions list; an empty note removes it
  - the destination can be renamed, and points can be deleted
  - **From list** puts your next prepared note on a point as its note
  - **Navigate back** works too: the instructions of the way there would be wrong backwards, so on the way back the turns are worked out again ("Turn right 1"...), crossings are kept, and so are your notes
- **How the instructions read:**
  - Unnamed sidewalks get the street they run along: "turn left onto the walkway, along G. Bethlena".
  - Sharp bends inside a long stretch are announced ("The route bends left"); gentle ones are followed silently.
  - Stretches shorter than 15 m are joined into one instruction (version 57: one sentence, "Turn left and straight after that turn right onto Čerešňová"; before: "... Then turn left ..."). With "In joined instructions ..., also say the distance of each short piece" (version 49, off by default) each piece has its own distance: "Turn right onto the walkway, 5 m. Then turn left onto Lesná, 13 m. Then turn right onto S. H. Vajanského, 102 m." It applies to routes planned after turning it on (the text is made when the route is planned).
  - **A short crossing** without traffic lights (up to 6 m, version 58) says how short it is, "over a short crossing (4 m)": often it only crosses a cycle path, or leads from a tram stop to the sidewalk, not across a street. Once the street it crosses is found by name, the usual words come back ("over a pedestrian crossing across ...").
  - **Pedestrian crossings** the route uses become part of the instructions, for example "over a pedestrian crossing across S. H. Vajanského", and "with traffic lights" when the router reports lights there. Each variant says how many crossings and traffic lights it has. Only crossings drawn in the map are known.
  - **Bollards and gates** on the path are said ("..., careful, a bollard", or on their own "Careful, a bollard on the path.", "Go through the gate.").
  - At the start the app says which way the first instruction is from where the phone points ("That is behind you"), and which side the destination is on ("At the end: your destination is on the left").
- **Navigation** uses the same engine as your own routes: "50 m, turn right onto Laurinská" ... "Turn right onto Laurinská", including what the map knows about crossings, steps and escalators.
- **Limits:** the route comes from the map. The map doesn't know about obstacles, road works or which crossings are safe, and GPS can be several meters off. It doesn't replace a cane, a guide dog or your own judgement.

### During any route navigation
- **Route instructions** on the main screen list all points of the route, with the current target marked and passed ones labelled. Pressing one opens its options (version 61; before, it asked whether to make it the target): **Go to this point now**, **Add my own note** (said when you reach the point, on planned and your own routes, kept in the saved route), **Save this route (with my notes)** for a route not saved yet, **Places around this point**, **Save this point as my place** and **More options** (plan a route, follow it), so a VoiceOver double tap can't change the target by mistake. The list is redrawn only when the target changes, so a screen reader's place in it isn't disturbed. A setting turns it off.
- **Your marked crossings on any route** (version 50, setting, off by default): while navigating any route (planned or your own), when you get within 6 m of the start of one of your marked crossings and the route goes across it (its far end is clearly closer to where you're heading), it says "Your marked crossing. Crossing Lesná, 12 m. ..." and guides you across in its measured direction, exactly as when crossing it from Saved routes; then the route goes on. A crossing beside the route is not used. It comes before a crossing known only from the map.
- **The intersection at a crossing** (version 50, setting, off by default): the instruction at a crossing of a planned route also says the nearest intersection (within 35 m), from the routing service's streets around it: "over a pedestrian crossing across S. H. Vajanského, at the intersection of G. Bethlena, Nábrežná and S. H. Vajanského". Filled in with the street names, one at a time.
- **Report to the map** (version 50, Quick actions): "A pedestrian crossing is missing here", "Traffic lights are missing here", "The intersection here is missing or wrong", "Another mistake in the map". After optional details (required for "another mistake") and a confirmation, it is sent as a public note to OpenStreetMap at your position, without your name, written in Slovak and English for the mappers with the GPS accuracy. The app says the note number, or that it couldn't be sent. Volunteer mappers can then fix the map (days to weeks); then this app and others using OpenStreetMap know it.
- **Crossings of a planned route** (experimental setting, off by default): arriving at a pedestrian crossing the map knows, the app holds the crossing's direction from the map ("I'll hold the direction across the crossing, 12 m."), with the same warnings as on a marked crossing, until "You have crossed."; then the route goes on.
- **At the start of a route** (setting, on by default): which way to turn to the first point ("Start. Turn left by about 60 degrees, then 60 m." or "Go straight on"), then "Direction right, go." once the phone points that way.
- **The screen reader is moved to the current point** when route navigation starts (setting, on by default): VoiceOver lands on "1. ..., current target" in Route instructions instead of staying where you were. While it is on the current point, it moves on with it when the next point becomes current. If you are elsewhere on the screen, it is left alone.
- **What comes next** (version 57, setting "At each point of a route, also say what comes next", on by default): reaching a point also says the next instruction, "Turn right onto the walkway, 38 m. Then turn left and straight after that turn right onto Čerešňová."; at the last stretch "Then your destination is on the left."; on your own routes "Now turn left, then 81 m and turn right."
- **The length at the start** (version 57, setting "At the start of a planned route, say its length and how long it takes", on by default): "452 m, about 5 min. At the end: your destination is on the left. Go north, 21 m."
- **Turn around** (version 57): off the route and walking away from the point (135 degrees or more off), "You are walking south; the point is to the north. Turn around and go north."
- **A record of the navigation** (version 58, setting "Keep a record of the last 3 route navigations in this phone", on by default): each route navigation keeps the route (and any recalculated route), every GPS fix (time, position, accuracy), the compass every 2 s and everything announced, in this phone only (the last 3). **Send or save the record of the last navigation** in Settings shares it as a file (the share sheet on iPhone, a file you choose where in the Android app), so a walk that went wrong can be checked exactly.
- **During a navigation** (version 59), Saved routes and What's nearby can be opened; choosing another destination asks "End the navigation that is running now and start ...?" first.
- **At the destination** (version 60): "Approaching the destination: Lesná 6, 25 m, ahead on the left." once within 30 m; walked past it (within 25 m, then 8 m further away): "You have passed the destination: Lesná 6 is behind you on the left, 20 m." instead of the general off-route message, at most every 30 seconds; with the countdown, being within 12 m of it counts as arriving. A planned route whose place is 12-40 m from the end of the path (a house behind a lawn, an address point inside a building) says at the end of the path "The destination is on the left, about 15 m from the path." (and at the start "At the end: ..."); it doesn't lead across the lawn or into the building.
- **Sound beacon** (version 61, setting in What a route says, off by default, best with headphones): during route navigation or while following a place, a short tone about every 1.2 s from the direction to go (the current route point): bright and high in the middle when you head straight at it (within 15 degrees), lower and from the left or right when it is to that side, deep when it is behind you; every 0.6 s within 20 m of it. It needs the compass and stays quiet while the app's own voice speaks. The idea comes from Microsoft Soundscape (now VoiceVista).
- **The first metres** (version 64, setting "At the start of a route, every 5 m say whether I'm getting closer to the point, for the first", 30 m by default): every 5 m of GPS progress, "Right way, 35 m.", or "Careful, you are moving away. The point is behind you on the left, 40 m." (with a vibration), or "You are not getting closer. ...", so a wrong start is noticed after a few metres.
- **Straight on to the end** (version 64, setting, on by default): after the last turn, "Then straight on all the way to the destination, 180 m." (when points without a turn, such as a crossing straight on, are still to come); a route with no turn at all says "The whole route is straight on, 180 m." at its start.
- **How much is left** (version 64, setting, off by default): at a point, "2 more instructions to the destination.", "1 more instruction ...", "This is the last instruction before the destination."; optionally "Halfway, 450 m to the destination." and thirds (routes of 150 m or more).
- **A sharp bend** (version 60) is said as a turn: "Turn right round the corner (no crossing)." A crossing is always said as such.
- **The distance to the next instruction only goes down** (version 59): it is measured along the route from its nearest point ahead of you, and a silent way point counts as passed once you are past it along the next stretch (within 30 m of its line), so walking beside the line (a parallel sidewalk) no longer makes it rise as a way point falls behind and then drop by 20 m.
- **The distance on screen with every fix** (version 57, setting, on by default): the top of the screen shows "48 m, Turn right onto Lesná" and the current point of Route instructions ends with ", 48 m to this point", updated with every GPS fix (about every second with faster location updates, otherwise about every 3 s). Neither is read out by itself: the top is not a live region, and the current point keeps its place for VoiceOver.
- **Along the route, not across the street** (version 57, setting "Guide along the route, not at an angle across the street to the point", on by default): where the map has no sidewalk, the route's line runs along the middle of the street (all of Čerešňová in Nové Zámky, for example). Within 8 m of the line, the direction used (for the fine direction correction and "it is ahead to the left") is the stretch's own direction, not straight at its point in the middle of the road, until 4 m before the point.
- **"You turned right"** (version 57) is said only once the compass points the new way and you've come 5 m closer to the next point, not when you just turn at the curb.
- **Leaving the route says more** (setting, on by default): besides "You are off the route", the app adds that you're moving away from the next point, probably the wrong way, and where that point is ("It is behind you, 40 m").
- **Which way you walk, and a point you walked past** (setting, on by default): the off-route message also says which way you have been walking (from your last 8 m or more of GPS) and which way the point is ("You are walking south-west; the point is to the north-east."). If you came within 25 m of the next point without reaching it and are now moving away, it says "You have probably walked past the point: Turn left onto Lesná. It is behind you to the left, 26 m." When the warning comes is set with "Warn that I'm leaving the route once I've walked away from the next point by" (automatically, or 5–30 m).

### Public transport trips (version 66, experimental)
At a place (Saved routes: **Train, bus, tram here**; a place's options: **Connections by train, bus or tram**) the app asks Transitous (https://transitous.org, a free and open journey planner built from public timetables) for connections from where you are: Slovak trains and Bratislava's trams, buses and trolleybuses; not the town buses of other towns, and no live delays in Slovakia. A connection shows every part with the stops on the way and their times; **Start the trip** walks you to the stop with the usual navigation, says what to board ("Get on: bus 40 towards Nové SND, leaves 9:30 from Hlavná stanica (platform or track D). Get off at ..."), counts down to the timetabled departure (5, 3, 2, 1 min, about 30 s, now: setting), then follows the ride by GPS: how much of it is done (20, 50, 75, 90, 95 %: setting), the next stop (setting), "Prepare to get off: the next stop is ..." (also when a train doesn't announce its stations), "Get off: ..." with a vibration; the next part starts by itself a minute later or with **I got off: go on**. **Where am I on the trip** and **End the public transport trip** are in Quick actions. Repeated connections from two timetable sources are listed once. Timetables: Transitous and its sources (https://transitous.org/sources/), maps © OpenStreetMap contributors; the attribution is shown under every list of connections.

Version 68: a saved place can have **my stop** (the connections list: *Set my stop for this place*; the stops around the place from Transitous `/api/v1/map/stops`, one item per name with all its platforms). Connections then end there: when the planner gets off earlier, the app follows the vehicle (`/api/v1/trip`) and, when it ends at its last stop, the next trip of the same line leaving the same stop within 5 minutes (`/api/v1/stoptimes`), so a tram that turns and goes on to my stop is one ride ("at Nám. Ľ. Štúra it turns: stay on"); if none gets there, it asks for connections to my stop itself. The walk from my stop uses my saved route when one starts where I am and ends where the walk ends (setting). Settings: extra minutes for each change (`additionalTransferTime`, default 5) and "prepare to get off" 2, 3 (default) or 5 minutes before arriving (by the GPS speed while moving, else by the timetable).

Since version 67 the walk to the first stop and from the last one may take up to 45 minutes (`maxPreTransitTime`/`maxPostTransitTime` 2700 s); Transitous's default of 15 minutes found nothing from a home 2.5 km from its station.

### Text reader (version 70, experimental)
A separate page, `reader.html` (Quick actions, *Reading text*). The camera picture is checked a few times a second on a small grey copy split into 16×12 cells: a cell with many light/dark changes both across and down is text; a colourful or shaded cell with detail is a picture; light grey cells are paper. From that it says where the text goes on beyond the picture, where a picture is and where the paper goes on, closer or farther, and to hold still (few strong changes = blurred). When the text is framed and steady, a quick reading of its part (Tesseract) checks it is readable and which way up (it tries upright, upside down and on its side) before the photo; it then says how many lines are in the picture and takes the photo (`ImageCapture.takePhoto` where the browser has it, else the video frame, up to 2600 px). Each photo is read (Tesseract, `slk`/`ces`/`eng` best_int data in `ocr/`, or Gemini with the person's own API key: all photos in one request, JSON with the text, what is missing and whether it is whole; the newest Flash model is chosen from the key's model list). Lines touching a photo's edge mean the text goes on there: it says where to move and takes the next part by itself once the phone has moved. Parts are put together: lines that match (edit distance) are kept once, the clearer reading wins; side by side, the same lines are joined where their words overlap, a word cut by the edge taken from the photo where it is whole. Reading aloud goes sentence by sentence with pause, previous and next. Settings: reading on the phone or with Gemini, the text's language, guidance by the reader's voice, the screen reader or beeps, take the photo by itself, page in parts, say the lines, guide to the middle, read aloud when whole, speed. The service worker keeps the recognition files (about 6 MB) in their own cache after the first use, so it works offline. In the Android app the camera doesn't work yet (the web view has no camera permission); choosing photos does.

### Explore intersections (version 61)
In Quick actions, **Explore intersections** finds the intersections within 130 m (nearest first, up to 4) from OpenStreetMap and says, for each, every street or path that leaves it, which way and whether it has a pedestrian crossing within 35 m: "Intersection Lesná, Čerešňová and footpath, 20 m, at 12 o'clock: Lesná, at 12 o'clock; Čerešňová, at 3 o'clock, with a crossing with traffic lights; Lesná, at 6 o'clock; footpath, at 9 o'clock." The nearest one is said at once; all are listed under headings. Directions are from the way the phone faces (as set in "How to say where a place is"); without the compass, north/south/east/west. Sidewalks drawn as their own lines, crossings, driveways and parking aisles are not counted as ways out, and two points a few metres apart (a street drawn as two lines) are one intersection. When the map servers are busy, the named streets from the routing service are used (no paths, no crossings). The idea comes from WalkersGuide.

### Comparing the routes with other routers (version 61)
`tests/compare_routers.py` sends the author's real walks to three open-source OpenStreetMap routers: Valhalla (used by this app), OSRM with the foot profile (used by openstreetmap.org) and BRouter (which OsmAnd can use). It prints the length, the turns each router would say and how much of the paths are the same (points within 12 m of the other route). In December 2026, on the short walks (Čerešňová 11 → Lesná 6, Lesná 6 → G. Bethlena 30, Vajanského → Lesná 6 in Nové Zámky, Richman and Šafárikovo námestie → the Department of Journalism in Bratislava) all three took the same paths (97–100 %), with lengths within 1–13 m. On the longer Nové Zámky station → Lesná 6 (2.7 km) they differed: about 70 % the same with OSRM, 18 % with BRouter, lengths 2667–2729 m. The routers don't decide how precise the guidance is outside: that depends on the GPS and on what the app says when.

In version 62 the app's own instructions were checked too, on 7 walks (also Lesná 6 → Hlavné námestie and the station → Lesná 6 in Nové Zámky, Bratislava main station → Šafárikovo námestie, Šurany station → Námestie hrdinov): each turn OSRM and BRouter both announce was looked for among the app's instructions, and each instruction's direction was compared with the real angle of the path. Findings:
- **Fixed:** a pedestrian crossing that starts with a turn of 45 degrees or more was said as "Cross at the pedestrian crossing" with no direction (Lesná 6 → G. Bethlena 30: 90 degrees left; Richman → Gondova 2: 71 degrees left). It now says "Turn left and cross at ...".
- Where the app and the others differ by a few metres of path (Čerešňová: Valhalla joins the street 90 m earlier than OSRM and BRouter, which then say "left and straight after that right"), it is the routers' choice of path, not a mistake in what the app says.
- OSRM often leaves out bends; BRouter says many "straight on". The app says the most street names and every crossing.

### Hands-free start and stop
- **`?go=1`:** https://matusbob.github.io/direction-assistant/?go=1 starts the straight-line assistant at once, for example from a Siri Shortcut or Back Tap. The first-run permission prompts still apply once per device.
- **Auto-start** (setting, off by default): the same, but it also works with the home-screen icon. If the phone refuses the compass without a tap (iOS can do this), the app says "Press Start once" instead of waiting silently.
- **Stop when I leave, start when I come back** (setting, off by default):
  - Going to the home screen or another app, or locking the phone, stops the straight-line assistant.
  - Coming back starts it again, facing the direction you're pointing at that moment. If you stopped it yourself, it stays stopped.
  - Route navigation and recording are never stopped by this.
- A screen wake lock is requested while walking, navigating or recording, so the screen doesn't lock by itself.
- A web app's sensors stop completely when it's in the background or the phone is locked, so keep it in front while you use it. The Android app doesn't have this limit.

### Accessibility
- Every announcement also goes through an accessible live region. That covers drift alerts, back on track, doing good, turn-by-turn, off-route, total distance, the compass warning and recording feedback. VoiceOver reads it even with the app's own voice turned off, so you don't need both. Each event is read once, without an echo.
- The sliders adjust by swiping, like native sliders, and announce the value with its unit. Each also has a **Menu** button with a list of values.
- Decorative labels are hidden from the screen reader.
- **Back** is at the top of every screen (before the title) and at the bottom. Screens two or more steps deep also have **Main screen**.
- Language: Slovak or English, with the button at the bottom of the screen.

### Settings
- (version 59) Drift is measured in **meters** at first (degrees when you choose them, remembered). The app asks the browser to keep its data for good (`navigator.storage.persist()`); added to the home screen, an iPhone doesn't clear it.
- (version 59) The very first start (nothing saved yet) asks once: "Should the app also speak with its own voice? If you use VoiceOver or TalkBack, choose Cancel..." (a web page can't tell whether a screen reader is on). OK sets "Only when drifting", Cancel leaves it off.
- (version 59) The app's own voice is **off** at first (VoiceOver or TalkBack read what it announces); once you choose a voice mode it is remembered. The page sets its language (`lang`) to Slovak or English, so a screen reader reads it with the right voice.
- (version 69) **Headings** to move quickly with a screen reader: **Direction Assistant** (the app's own heading: status, Start, Set Direction, Done with this stretch; the status is no longer a heading), **Navigation** (Saved routes, route instructions and, while a route or trip runs, **Right now**: Where am I on the trip, I got off, End the trip, Route points, Recalculate), **Quick actions** in groups (Where I am; Places and search; Crossings and the map; Announcements), **Nearby and trying out**, **Settings**. The app's description moved to the bottom, above Back to the top.
- (version 69) **Every settings section is a heading with a button** that opens or closes it (`aria-expanded`), collapsed at first, each remembered; settings opened before version 69 open with all sections. Trips by train, bus or tram have their own section.
- (version 58) Headings to move quickly with a screen reader: **Navigation** (status, Start, route instructions), **Quick actions**, **Settings** (the heading is the button) and, inside the settings, Straight-line walking; Voice, sound and vibration; Route navigation; Crossings; What a route says; Places, screen and other.
- (version 58) The settings are hidden behind one **Settings** button (aria-expanded: collapsed or expanded) that shows or hides them all; whether they are shown is remembered.
All settings are remembered. New features are usually off by default, so nothing changes unless you turn them on. The exceptions were asked for as the normal behaviour and can each be turned off: moving the screen reader to the current point (44), in version 45 the distance at each point, the walking direction / missed point when off the route, and which of your points you're at in What's nearby, in version 46 the countdown "10 m, 5 m and now", and in version 47 the turn advice at the start of a route.

| Setting (Slovak name in the app) | Default |
|---|---|
| Units: degrees or meters | degrees |
| Citlivosť (stupne) - sensitivity in degrees, 5–40 | 15 |
| Citlivosť (metre) - sensitivity in meters, 0.5–15 | 5 m |
| Režim medzi prekážkami - obstacle mode, and how long a drift must last (2–10 s) | off, 5 s |
| Režim hlasového výstupu - voice: off / only when drifting / always | only when drifting |
| Pípanie pri vybočení - spatial audio beeps | on |
| Pípanie a hlas aj pri prepínači ticha na iPhone - beeps and voice with the side switch on silent | on |
| Ignorovať kývanie ruky - ignore the hand swinging: off / 0.5 / 1 / 2 s | off |
| Aj na priechodoch - the swing filter also on crossings | off |
| Vibrácie pri vybočení - vibrations | on |
| Oznámiť štatistiku po zastavení - statistics on stop | on |
| Ideš dobre každých X metrov - "Doing good" every X meters (1–50) | off, 10 m |
| Jemná korekcia smeru počas navigácie trasy - fine correction during route navigation | off |
| Vynechať automatické odpočítavanie - rely on my own point notes only | off |
| Rýchlejšie aktualizácie polohy - GPS every second instead of every 3 s | off |
| Keď odídem z trasy, povedať aj... - say where the next point is when off the route | on |
| Upozorniť, že sa vzďaľujem od trasy - off-route distance: automatic / 5–30 m | automatic |
| Keď odídem z trasy, povedať aj, ktorým smerom idem... - walking direction and a missed point when off the route | on |
| Keď odídem z trasy, sama ju prepočíta - recalculate by itself when off the route | on |
| Keď dokončím nahrávanie trasy, zistiť, cez ktoré ulice som išiel... - name a recorded route by its streets | on |
| Vibrácie pri navigácii (vľavo 1-krát, vpravo 2-krát, mimo trasy 2 dlhé, opačným smerom 3 dlhé) - navigation vibrations | on |
| Počas navigácie trasy hlásiť vzdialenosť k ďalšiemu bodu - every N meters / every 5–30 seconds | every N meters |
| Pred každou odbočkou, priechodom alebo bodom odpočítavať - countdown before each point: off / 10, 5 / 10, 3 / 15, 10, 5 / 20, 10, 5, 3 / 5, 3 / 5, 2 m and now | 10 m, 5 m and now |
| Kedy povedať „teraz“ - at the point (as close as GPS can tell) / 1 / 2 / 3 m before | at the point |
| Pri každom bode trasy povedať aj, ako ďaleko je ďalší - distance to the next point at each point | on |
| Pri spojených pokynoch povedať vzdialenosť aj ku každému kúsku - distance of each short piece in joined instructions | off |
| Pri každom bode trasy povedať aj, čo príde potom - what comes next at each point | on |
| Na začiatku plánovanej trasy povedať jej dĺžku a ako dlho potrvá - length and time at the start | on |
| Viesť pozdĺž trasy, nie šikmo cez ulicu k bodu - along the route's line, not at an angle across the street | on |
| Vzdialenosť k ďalšiemu pokynu zobrazovať hore aj pri aktuálnom bode... - the distance on screen with every fix | on |
| Uchovať v telefóne záznam posledných 3 navigácií trasy - a record of the navigation | on |
| Na začiatku trasy povedať, kam sa otočiť - turn advice at the start of a route | on |
| Na priechode upozorniť, keď vybočím o viac ako - crossing limit: 5 / 8 / 10 / 15 / 20 degrees | 10 degrees |
| Počas prechodu potvrdzovať „smer správny“ - no / every 2 / 3 / 5 m | no |
| Experimentálne: na plánovanej trase držať smer cez každý priechod, ktorý pozná mapa - map crossings | off |
| Na každej trase použiť moje označené priechody - your marked crossings on any route | off |
| Pri priechode na plánovanej trase povedať aj najbližšiu križovatku - intersection at a crossing | off |
| Potvrdiť, keď som odbočil správne - turn confirmation | on |
| V „Čo je blízko?“ povedať, pri ktorom mojom bode som... - which point I'm at, nearest stairs / entrance / platform | on |
| Hlasová spätná väzba počas automatického nahrávania - voice while recording | on |
| Oznámiť celkovú vzdialenosť do cieľa - total distance to destination | on |
| Po otvorení aplikácie hneď spustiť asistenta - auto-start | off |
| Vypnúť asistenta, keď odídem z aplikácie... - stop when I leave, start when I come back | off |
| Zobraziť všetky body trasy - route instructions on the main screen | on |
| Po spustení navigácie trasy presunúť kurzor čítačky na aktuálny bod - move the screen reader to the current point | on |
| Zobraziť rýchle tlačidlá - quick actions | on |
| Ako hovoriť, kde sa miesto nachádza - directions: sides / clock face / compass | sides |
| Priebežne aktualizovať „Moja poloha“ - keep My location updated all the time | off |
| V Okolí ukazovať aj miesta bez názvu - places without a name from own map data | off |
| Dĺžka kroku - step length for the step estimate (0.4–1.2 m) | 0.7 m |

### Updates, offline use and storage
- (version 58) **A new version loads by itself:** on every launch and each time the app comes back to the front it checks the published version (`sw.js`); when it is newer, it says "A new version 59 is ready, loading it. Your data and settings stay." and reloads, never during navigation, recording or train watching (then once they are over), and only once per version (if the network is too slow to bring the new page, it doesn't loop). The language is the phone's (Slovak or Czech: Slovak) until you change it; then your choice is remembered like all settings.
- **Installable and offline:** the app installs as a home-screen app (PWA) and opens offline. The map features need the internet.
- **Updates arrive reliably:**
  - When online, the page is always loaded fresh. The saved copy is used offline, or if the network takes more than 5 seconds.
  - The app checks for a new version every time it's opened or brought to the front. An update can't store a stale copy from the browser's cache.
  - Phones stuck on a version before 38 are reloaded once automatically.
  - A Wi-Fi login page is never saved in place of the app.
- **iPhone note:**
  - Safari and the home-screen icon keep separate saved routes and settings.
  - Safari may clear a website's data if it isn't opened for about a week; the home-screen icon doesn't.
  - Use the icon as your main way in, and export routes as GPX now and then as a backup.
  - Right after an update, the first launch can still show the previous version. Close the app and open it again.

### Map data and services
- Addresses, intersections, places, search and planned routes use OpenStreetMap data (© OpenStreetMap contributors, credited in the app footer).
- They come through the public Nominatim, Photon, Overpass and Valhalla services, plus the app's own copy of OpenStreetMap in `data/poi1/`.
- These services need an internet connection. They are called only when you ask for something, or, for the My location line, after you've moved.
- Map data can be incomplete or out of date. It doesn't know about obstacles or road works.

## Android app (experimental)
From version 1.2 the app shows the whole web app (the same as on the iPhone, always the newest version) and adds what a web page can't do: the straight line keeps working with the screen locked and the phone in a pocket, with vibration. The earlier native screen is still there as the **simple screen**.

**Download (version 1.2):** https://matusbob.github.io/direction-assistant/downloads/smerovy-asistent.apk

### Installing the APK
1. On the phone, open the link above in Chrome and download the file.
2. Open the downloaded file (from the download notification, or Files → Downloads).
3. If Android asks, allow **Install unknown apps** for Chrome, then go back and choose **Install**.
4. Google Play Protect may warn that the app is from an unknown developer, because it isn't from the Play Store. Choose **Install anyway**.
5. On the first Start, allow notifications. If you choose meters or turn on "Doing good", also allow location.

A newer APK installs over the old one and keeps your settings.

### Updates
From version 1.1 the app looks for a new version itself (setting **Automatické aktualizácie**, on by default):
- When you open the app, at most once every 6 hours and never while it's guiding, it reads `downloads/version.json` on this site. **Skontrolovať aktualizáciu teraz** in Settings checks at once and also tells you when you already have the latest version.
- If there is a newer version, it says which one and what's new, with **Aktualizovať** and **Neskôr**.
- **Aktualizovať** downloads the APK from this site, checks it against the SHA-256 in `version.json` (a different file is not installed), and hands it to Android's installer.
- The first time, Android asks you to allow **Install unknown apps** for Smerový asistent: the app explains it and opens that setting; turn on **Allow from this source** and go back, and the update goes on.
- Android then usually asks you to confirm **Update**. Once the app has installed an update itself, Android 12 and newer may install later ones without asking, but that's up to the phone.
- Fully silent updates in the background are only possible from an app store such as Google Play, so the app always asks first.

### The web app inside (version 1.2)
- **Opening the app shows the web app** from this site (`https://matusbob.github.io/direction-assistant/`) with everything it has. It keeps itself up to date like the web app; after the first start it works offline too. Without a connection the first time, the app offers **Skúsiť znova** or the simple screen.
- **Straight line:** Start in the web app starts the guidance in the app's service, with the web app's settings (degrees or meters and their sensitivity, voice, sounds, vibrations, Doing good, language). From then on it's the Android guidance described below: it keeps going with the screen locked, says its messages with its own voice (or gives them to TalkBack with the voice off) and vibrates. The page shows its state and messages, and **Repeat last announcement** has them. Set direction and Stop work in the page and in the notification; a setting changed in the page while guiding is used at once. Opening the app again while it guides shows it running. "Stop when I leave the app or lock the phone" doesn't stop it in the Android app.
- **Voice, vibration, sharing and files** of the web app go through the app: the phone's text-to-speech voice, its vibration, Android's share sheet for My location, and choosing where to save an exported GPX. Importing a GPX file opens the phone's file picker.
- **Route navigation with the screen locked** (version 1.3): during the navigation of any route (your own, planned, a marked crossing), the app's service hands the GPS fixes (every second) and the compass (10 times a second, the edge closer to level: the top lying flat, the back upright in a pocket) to the web app, which guides as usual: instructions in the app's voice, beeps with the app's sound, vibrations. It keeps going with the screen locked and the phone in a pocket. The notification, also on the lock screen, shows the route's current state and **Stop**, which ends the route in the web app. Without location access the route doesn't start and it says so. With version 1.2 of the app, the web app uses its own GPS and compass and keeps the screen on instead.
- **Planned routes, places nearby, search** work as in the web app. Recording a route and the GPS-free step counting still need the screen on.
- **The phone's Back** closes the web app's open window, as its Back button does; on the main screen it leaves the app running in the background.
- **Links to other sites** (maps, OpenStreetMap) open in the browser. Only the project's own pages can use the app's bridge.
- **Android aplikácia: jednoduchá obrazovka a aktualizácie** (at the bottom, next to the language button) opens the simple screen.

### The simple screen
- **One screen:** a large **Start / Stop** button, **Set direction** and **Settings**, including the update settings. While it runs, the notification has Set direction and Stop too, including on the lock screen.
- **Drift in degrees or meters** (meters are new in version 1.1, setting **Merať vybočenie v**, degrees by default):
  - **Degrees:** the compass only, so it works indoors too.
  - **Meters:** as in the web app, how far to the side you'd be if you'd walked the whole way from where the direction was set at your current angle: the compass angle times the distance walked from GPS. It's said in meters ("Drift right, 3 meters"). Allowed drift 1, 2 (default), 3, 4, 5, 7, 10 or 15 m.
  - Right after setting the direction you haven't walked yet, so a turn of 45 degrees or more is a hard drift at once, said in degrees.
  - Meters need GPS. Until there is a good fix (20 m or better, in the last 10 s), it guides in degrees with the degrees setting, so it's never silent; it says "No GPS yet. Guiding in degrees until it's ready.", "GPS ready, guiding in meters." and "GPS lost. Guiding in degrees until it's back." Without location access it says so together with "Direction set" and guides in degrees.
  - The choice applies from the next Start. It works with the screen locked too.
- **The same straight-line behaviour as the web app:**
  - The direction is taken 1.2 s after Start.
  - Within the allowed deviation: a quiet tick every 2.5 s, and one warning tick at 70 % of it.
  - Beyond it:
    - beeps from the side you drift to, faster and higher the further off
    - vibration: drifting right is one continuous buzz, left is pulses, both stronger when you're far off
    - a spoken message at most every 3 s ("Drift right, 20 degrees", "Back on track.")
  - A summary on Stop ("You drifted 2 times.").
- **"Ideš dobre" / Doing good** every 10, 20, 50 or 100 m from GPS. It is off by default and asks for location only when you turn it on. It includes a weak-GPS warning.
- **Compass calibration warning** when readings jump or the sensor reports low accuracy.
- **However you carry the phone:**
  - Lying flat, it follows the top edge.
  - Held or carried upright, for example in a front pocket either way up, it follows the back of the phone.
  - The way that is closer to level when you set the direction is kept for the whole walk. If you change how you hold the phone, press Set direction again.
- **Settings:**
  - Merať vybočenie v - measure drift in: degrees / meters (default degrees)
  - Povolená odchýlka - allowed deviation, 5–40 degrees (default 15)
  - Povolená odchýlka v metroch - allowed drift in meters, 1–15 m (default 2; from the web app also halves, such as 1.5 m)
  - Zvuky - sounds
  - Vibrácie - vibrations
  - Hlas - voice: off / only when drifting / always
  - Ideš dobre - Doing good
  - Jazyk - language: phone / Slovak / English
  - Automatické aktualizácie - automatic updates: on / off (default on)
  - Skontrolovať aktualizáciu teraz - check for an update now
  
  With the app's own voice off, messages go to TalkBack while the app is open, so nothing is read twice.
- **Languages:** Slovak and English throughout, including the voice. This needs the phone's text-to-speech voice for that language.
- **Background:** it runs as a foreground service while guiding; nothing runs after Stop.
- **The app's name is said once** (version 1.1): there is no title bar any more, only the heading on the screen, so TalkBack doesn't read "Smerový asistent" twice.

Source, build and test instructions: [`android/`](android/README.md).

## Testing status
- **Web app.** Every version is tested before it is published:
  - automated browser tests of every feature, with recorded map answers
  - comparison against the previous version, so nothing changes by accident
  - checks against the real map services around Lesná 6, Nové Zámky
  - real use on an iPhone with VoiceOver by the author: saved points, and being told when you reach one, were reported to work dependably
  - **Places without a name (43), saving planned routes and the moved VoiceOver cursor (44), and in version 45 the new kinds of route, the walking-direction and missed-point messages, Recalculate the route and the station points, the version 46 countdown ("5 m", "now"), and the version 47 marked crossings (how well the iPhone compass holds the direction outside, and when "You have crossed" comes) still need checking on the iPhone and outside.** GPS jumps of a few meters can make "walked past the point" or the walking direction wrong now and then.
- **Android app.** Tested on a simulated Android (Robolectric) and with unit tests. Version 1.0 was installed and started on a Pixel 7 with TalkBack by the author; degrees work dependably indoors. Still to check on the device, at home first and then outside with someone sighted nearby:
  - how the compass behaves in a pocket
  - how it works with the screen off
  - vibration strength
  - **version 1.1:** meters outside (GPS distance is only as good as the GPS, a few meters either way), the GPS messages, the update from 1.1 to a later version on the phone (the installer and its questions can only be simulated here), and that the name is now read once
  - **version 1.3:** route navigation with the screen locked: whether the web part keeps up when Android saves battery with the screen off (the design hands it every fix and compass reading so it doesn't depend on its own timers, but only the phone can show this), the lock-screen notification, Stop in it
  - **version 1.2:** the web app inside the app with TalkBack (it's Chrome's engine, so it should read as in Chrome), the straight line started from the web app with the screen locked, the app's voice and vibration for the web app, sharing, saving and opening GPX files, and the phone's Back. The bridge is tested on both sides here (the app on a simulated Android, the web app in Chromium with a stand-in for the app), but not the two together on a phone.

## License
MIT (see `LICENSE`). Questions and contact: the issues of this GitHub repository.

## Files
- `index.html`: the current web app, the same as `smerasistentv3.html`. It is kept in sync, so the link above always shows the latest version.
- `smerasistentv3.html`: the latest version and the source of truth for `index.html`.
- `sw.js`: the service worker, which handles updates and offline use. `manifest.json` and the icons are for installing the app.
- `v2.html`: an earlier version, kept for reference.
- `data/poi1/`: the app's own map data.
  - Points of interest in Slovakia as small tiles (0.02° × 0.03°, about 2 × 2 km), with `meta.json` (date, tile list).
  - Derived from OpenStreetMap (© OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/)), made with `tools/poi/` (see [its README](tools/poi/README.md)).
- `android/`: the Android app's source. `downloads/smerovy-asistent.apk` is its latest build, and `downloads/version.json` says its version and SHA-256 for the app's updates.
- Your places (Stations and places) are kept in the browser's storage, like saved routes.
- `tests/`: automated tests of the web app with recorded map answers (see [its README](tests/README.md)); `tests/test_android.js` tests the web app's side of the Android bridge.
