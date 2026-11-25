# Changelog

## Unreleased — Recording view counters (2026-11-25)

- Add a small, scoped grey eye/total to recording cards and count only after ten seconds of actual playback, with anonymous browser-session deduplication.
- Prepare a public-read-only aggregate table, restricted atomic counting RPC, short-lived tickets and persistent rate limits behind a dependency-free Edge Function.
- Preserve source texts, both calendars, existing audio/admin behavior and PWA strategy. Add playback, permission, quota and isolated Chrome regressions.
- Backend migration, secrets, function deployment, GitHub push and Netlify deployment remain pending explicit approval.


## Unreleased — Calendar data organization (2026-11-25)

- Move current Saints Calendar metadata, aliases and guarded editorial relationships into assets/js/data/calendar/saints-editorial.js, after the unchanged four source layers.
- Preserve all 366 approved presentation models, original texts, native picker, card markup, styling and Events Calendar behavior.
- Consolidate calendar review and editorial documentation under docs/calendar/; retain historical evidence snapshots separately from runtime data.
- Validate runtime relationships against evidence without generating runtime files from documentation. Add the calendar script to the existing PWA precache without changing its strategy.
- Make integrity tests independent of local branch/tag names for a full main-only clone. Publication remains pending approval; no remote or production operations performed.

## Unreleased ? Phase 1 project organization (2026-11-24)

- Capture current local source and SHA-256 inventory before restructuring, including manual typography fixes.
- Preserve the baseline on main and baseline/pre-structure; organize files on refactor/project-structure.
- Group static assets, scripts, datasets and historical notes; update references and PWA cache name.
- Add architecture, development, deployment, dependency and validation documentation and local checks.
- Preserve data, stylesheet, images, runtime logic and dependency versions. No ES module extraction, deployment, publication or database changes.

## Historical releases

The following supplied release notes are reproduced in full, in their original Greek, without editorial corrections. Original files remain byte-identical in docs/history/. Historical statements describe their original releases and are not fresh verification. No notes were supplied for v51?v53 or v64; dates are not inferred. README_V65_NO_ZOOM.txt identifies itself as v65.1.

### README_V50.txt

[Original note](docs/history/README_V50.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ · Ι.Ν. ΑΓΙΟΥ ΝΙΚΟΛΑΟΥ ΠΑΤΡΩΝ · ΕΚΔΟΣΗ 50

ΔΙΟΡΘΩΣΕΙΣ
- Εισαγωγή επιβεβαιωμένης συνάξεως την Πέμπτη 5 Νοεμβρίου 2026, ώρα 20:00,
  στον Ι.Ν. Αγίου Νικολάου Πατρών, με ομιλητή τον π. Ιερόθεο.
- Αφαίρεση της επιλογής «Ακολουθίες» από την αρχική οθόνη.
  Το Μικρό Απόδειπνο παραμένει διαθέσιμο στις Προσευχές.
- Τρεις επιλογές στην αρχική: Προσευχές, Ηχογραφημένες Συνάξεις, Εκδηλώσεις.
  Τα τρία πλαίσια δεν περιέχουν πλέον εικονίδια ή βελάκια.
- Η εκδήλωση εμφανίζεται στις Προσεχείς δραστηριότητες και στο ημερολόγιο
  στις 5/11/2026. Ο ομιλητής αναγράφεται και στην αναλυτική κάρτα.

Η εκδήλωση καταχωρίστηκε στο events.js. Για νέα γεγονότα τροποποιήστε
το events.js και ανεβάστε το νέο σύνολο αρχείων στο Netlify.

Δεν τροποποιήθηκαν οι προσευχές, το εορτολόγιο, η φωτογραφία ή το header.
Ελέγξτε τα δικαιώματα φωτογραφιών και θρησκευτικών κειμένων πριν από
δημόσια αναδιανομή, όπως και στις προηγούμενες εκδόσεις.
~~~

### README_V54.txt

[Original note](docs/history/README_V54.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ v54 — ΑΜΕΣΟΣ ΕΛΕΓΧΟΣ ΑΡΧΕΙΟΥ

ΔΙΟΡΘΩΣΕΙΣ
• Έλεγχος μεγέθους αμέσως στην επιλογή ηχογράφησης.
• Έλεγχος επέκτασης MP3/M4A/WAV/OGG.
• Εμφάνιση μεγέθους και εξήγησης δίπλα στο αρχείο, χωρίς αποκοπή μηνύματος.
• Απενεργοποίηση αποθήκευσης όταν το επιλεγμένο αρχείο είναι άκυρο.
• Ενεργοποίηση μετά από έγκυρη επιλογή ή ακύρωση επιλογής (χρήσιμο για πρόχειρα/επεξεργασία).
• Το γενικό μήνυμα αποθήκευσης εμφανίζεται στην αρχή του παραθύρου.
• Το παράθυρο φόρμας έχει δική του κύλιση σε κινητά και μικρές οθόνες.
• Ανανέωση service worker και CSS/JS cache versions.

ΤΟ SUPABASE
Το bucket synaxis-audio παραμένει στο 50 MiB (52.428.800 bytes).
Δεν άλλαξαν πίνακες, χρήστες, πολιτικές ασφαλείας ή δημοσιευμένο περιεχόμενο.

ΕΓΚΑΤΑΣΤΑΣΗ
Αντικαταστήστε τα αρχεία της v53 με αυτά της v54 στον ίδιο φάκελο του site, κρατώντας backup.
Ανανέωση/κλείσιμο και επανεκκίνηση PWA αν συνεχίζει να δείχνει την παλιά μορφή.
~~~

### README_V55.txt

[Original note](docs/history/README_V55.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ — v55

Νέα λειτουργία: Αυτόματη τοπική μετατροπή ηχογραφήσεων σε MP3 (mono, 22050 Hz, 48 kbps ή χαμηλότερο όταν χρειάζεται για το όριο 50 MiB).
Η μετατροπή ξεκινά μόλις επιλεγεί μη-MP3 ή MP3 άνω των 50 MiB, με ένδειξη προόδου και δυνατότητα ακύρωσης. Το τελικό MP3 αποθηκεύεται στον Supabase bucket synaxis-audio μόνο όταν πατηθεί Αποθήκευση.

Τα πολύωρα αρχεία απαιτούν αρκετή RAM στη συσκευή για αποκωδικοποίηση μέσω Web Audio. Ειδικά σε iOS ενδέχεται να αποτύχουν για μεγάλα αρχεία. Δεν γίνεται αποστολή του αρχικού αρχείου σε εξωτερική υπηρεσία μετατροπής.

Ο MP3 encoder χρησιμοποιεί μέσω HTTPS τη βιβλιοθήκη lamejs 1.2.1, LGPL-3.0: https://github.com/zhuker/lamejs. Χρειάζεται σύνδεση στο διαδίκτυο για την πρώτη μετατροπή.

Η υπάρχουσα βάση Supabase, η σελίδα προσευχών, οι εκδηλώσεις, το footer, το logo και το design παραμένουν αμετάβλητα.

Για εγκατάσταση ανέβασε όλα τα αρχεία (συμπεριλαμβανομένου του νέου mp3-worker.js) στο root όπου βρίσκονται τα αρχεία της v54.
~~~

### README_V56.txt

[Original note](docs/history/README_V56.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ — v56

Διόρθωση Supabase check constraint recording_source κατά την αποθήκευση/αντικατάσταση ηχογράφησης.
Για αρχεία που ανεβαίνουν στο Storage κρατάμε μόνο storage_path και θέτουμε audio_url = NULL.
Η δημόσια διεύθυνση παράγεται δυναμικά από το storage_path όταν διαβάζεται η ηχογράφηση.
Επιβεβαιώθηκε ο κανόνας στη ζωντανή βάση: CHECK (audio_url IS NULL OR storage_path IS NULL).
Δεν έγινε καμία μεταβολή στην παραγωγική βάση, στους λογαριασμούς ή στα δεδομένα.
Αυτόματη μετατροπή MP3 και όλες οι προηγούμενες λειτουργίες παραμένουν.
Για εγκατάσταση ανέβασε όλα τα αρχεία του ZIP στο root όπου βρίσκονται τα αρχεία της v55.
~~~

### README_V57.txt

[Original note](docs/history/README_V57.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ — v57

Η ένδειξη αποθήκευσης, η πρόοδος μεταφόρτωσης και τα μηνύματα σφάλματος εμφανίζονται τώρα ακριβώς πάνω από το κουμπί αποθήκευσης.
Η ίδια συνεπής τοποθέτηση εφαρμόζεται στις φόρμες ηχογραφήσεων και εκδηλώσεων.
Όταν αρχίζει η αποθήκευση, το παράθυρο μετακινείται στο κάτω μέρος για να είναι ορατή η πρόοδος.
Περιλαμβάνει όλες τις διορθώσεις της v56 (recording_source), μετατροπή MP3, τα υπάρχοντα στοιχεία και την αρχική διάταξη.
Το Supabase δεν τροποποιείται και δεν απαιτείται migration.
Εγκατάσταση: ανέβασε όλα τα περιεχόμενα στον ίδιο φάκελο του website και ανανέωσε την PWA.
~~~

### README_V58.txt

[Original note](docs/history/README_V58.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ — v58

1. Αρχική σελίδα: ο τίτλος άλλαξε σε «Ὅλα κατ’ εὐχήν, ὅλα εὐλογημένα» (πολυτονικό).
2. Το σταυρουδάκι έγινε σταθερό λευκό SVG για iPhone/Android, αντί emoji.
3. Ηχογραφημένες Συνάξεις: μόνο ο τίτλος φαίνεται αρχικά. Πατώντας τον ανοίγει ο player, τα στοιχεία και το κουμπί «Λήψη ηχογράφησης». Ξαναπατώντας κλείνει. Ένα αρχείο ανοικτό κάθε φορά.
4. Η λήψη για Supabase public Storage χρησιμοποιεί την τεκμηριωμένη παράμετρο ?download και φιλικό όνομα αρχείου.
5. Ο Admin μπορεί κανονικά να προσθέτει, να επεξεργάζεται και να αφαιρεί ηχογραφήσεις και εκδηλώσεις. Δεν άλλαξαν πίνακες/ρυθμίσεις Supabase.
6. Η v58 αλλάζει το service-worker cache για ανανέωση της PWA.

Εγκατάσταση: ανέβασε ΟΛΑ τα αρχεία του ZIP στον ίδιο φάκελο της εφαρμογής αντικαθιστώντας τα προηγούμενα. Αν ανοίγεις ως PWA, κλείσε/άνοιξέ την αφού ενημερωθεί.
~~~

### README_V59.txt

[Original note](docs/history/README_V59.txt)

~~~text
Νεανική Σύναξη — v59 (εκκλησιαστική τυπογραφία)

Βάση: το αρχείο Neaniki_Synaxi_v58_White_Cross_Recordings(1).zip που ανέβασε ο χρήστης.

Αλλαγές:
- Ευθυγραμμισμένα/πλήρως στοιχισμένα κείμενα προσευχών και απολυτικίων.
- Λευκό αναγνωστικό πλαίσιο με μαύρο κείμενο και μεγάλα κόκκινα αρχικά.
- Κόκκινοι, κεντραρισμένοι δοξολογικοί στίχοι και κόκκινες σημάνσεις επαναλήψεων.
- Αφαιρέθηκε από ΕΠΕΞΗΓΗΜΑΤΙΚΗ σημείωση η αναφορά στη Μητρόπολη Λεμεσού.
- Το κείμενο των προσευχών (οι ίδιες οι τιμές "text") διατηρήθηκε ακριβώς.
- Νέα έκδοση cache για PWA και ανανέωση asset versions.

Δεν τροποποιήθηκαν: Supabase, admin, ηχογραφήσεις, εκδηλώσεις, εικόνες, footer.
~~~

### README_V60.txt

[Original note](docs/history/README_V60.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ — v60 (τάξη της Συνάξεως)

Βάση: v59, με το νέο ευανάγνωστο content.js, το οποίο ζητήθηκε για επεξεργασία στο VS Code.

Μόνες αλλαγές περιεχομένου:
1. Τίτλος «Ἔναρξις κατὰ τὴν τάξιν τῆς Συνάξεώς μας».
2. Οἶκος Α΄: Τριπλή επανάληψη μόνο του «Ἄγγελος πρωτοστάτης ... τὸ Χαῖρε» και μετά από κάθε επανάληψη «Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.» με κόκκινα.
3. Οἶκος Τ΄: Τριπλή επανάληψη μόνο του «Τεῖχος εἶ ... προστρεχόντων» και μετά από κάθε επανάληψη «Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.» με κόκκινα.
4. Οἶκος Ω΄: Η καταληκτική φράση «καὶ τῆς μελλούσης ... Ἀλληλούϊα.» τρεις φορές: ψάλτης (μαύρο), Σύναξη (κόκκινο), ψάλτης (μαύρο). Η υπάρχουσα ένδειξη «(ἐκ γ΄)» παραμένει αμετάβλητη.
5. Στο Μικρό Απόδειπνο και στις δύο εμφανίσεις της ευχής «Δι᾽ εὐχῶν»: αφαιρείται μόνο το «καὶ σῶσον».

Τα υπόλοιπα κείμενα, η διάταξη, οι ηχογραφήσεις, οι εκδηλώσεις, το Admin Panel και η σύνδεση Supabase παραμένουν ως είχαν.
Αλλάζει μόνο στο app.js το χρώμα των συγκεκριμένων αποκρίσεων.
Στο index.html/sw.js ενημερώνεται μόνο ο αριθμός έκδοσης/cache.
~~~

### README_V61.txt

[Original note](docs/history/README_V61.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ — v61 (προσθήκη πριν από το «Ἄσπιλε»)

Βάση: v60, χωρίς αλλαγές στο Supabase, Admin, ηχογραφήσεις, άλλες προσευχές ή γραφικά.
ΑΛΛΑΓΗ ΜΟΝΟ στην ευχή «Ὁ ἐν παντὶ καιρῷ», λίγο πριν από το «Ἄσπιλε»:
- «Τὴν τιμιωτέραν ... σε μεγαλύνομεν.»: Σύναξη, κόκκινο.
- «Ἐν ὀνόματι Κυρίου, εὐλόγησον, πάτερ.»: Σύναξη, κόκκινο.
- «Κύριε, ἐλέησον. (ιβ΄)»: ιερέας, μαύρο.
- «Καὶ σῶσον ἡμᾶς, Παναγία Παρθένε.»: ιερέας, μαύρο.
Συνεχίζεται αμέσως η υπάρχουσα ευχή «Ἄσπιλε, ἀμόλυντε ...» χωρίς αλλαγή.

Αρχεία που άλλαξαν: content.js, app.js, index.html (έκδοση), sw.js (cache).
Το παρόν αποτυπώνει τον τρόπο απαγγελίας όπως υπαγορεύτηκε από τον χρήστη, χωρίς ανεξάρτητη λειτουργική επαλήθευση.
~~~

### README_V62.txt

[Original note](docs/history/README_V62.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ v62 — Μικρὸν Ἀπόδειπνον, τάξις τῆς Συνάξεως

Βάση: πλήρης v61. Δεν άλλαξαν εικόνες, λογότυπο, γραφικά, Admin, Supabase,
ηχογραφήσεις, εκδηλώσεις, Χαιρετισμοί ή αυτοτελείς προσευχές.

Στη μικρή ακολουθία ΜΟΝΟ: μετά το «Ἄσπιλε»:
  1. «Θεοτόκε Παρθένε, χαῖρε...» τρεις φορές, με ολόκληρο το κείμενο κάθε φορά.
  2. «Καταληκτικοὶ ὕμνοι» με τους έξι ύμνους της φωτογραφίας σε σειρά
     αριστερή στήλη από πάνω προς τα κάτω και μετά δεξιά στήλη από πάνω προς τα κάτω.
  3. Ακολουθούν «Ἄλαλα τὰ χείλη» και «Πᾶσαι τῶν Ἀγγέλων», όπως είχε
     ζητηθεί προηγουμένως, μετά τους έξι.

Οι προηγούμενες ενότητες μετά το «Ἄσπιλε» αφαιρέθηκαν ΜΟΝΟ από την ανάγνωση
του Μικρού Αποδείπνου. Οι ίδιες προσευχές, όπου υπάρχουν ως αυτοτελείς,
διατηρούνται ανέπαφες.

Αλλαγμένα αρχεία: content.js (κείμενο), index.html (cache buster), sw.js (cache name).

Έλεγχοι: node --check σε JavaScript, σύγκριση αναλλοίωτων δεδομένων, ZIP integrity.
Η εκκλησιαστική σειρά αποτυπώνει τις οδηγίες της Συνάξεως και δεν έχει
επαληθευθεί ανεξάρτητα ως γενικό λειτουργικό τυπικό.
~~~

### README_V63.txt

[Original note](docs/history/README_V63.txt)

~~~text
Νεανική Σύναξη v63 — Διόρθωση εμφάνισης αρχικών γραμμάτων

Αλλαγές μόνο στα app.js, style.css, index.html, sw.js.
- Τα αρχικά γράμματα παραμένουν κόκκινα χωρίς float ή διακοπή της λέξης.
- Τα πολυτονικά γράμματα δεν επικαλύπτονται από το διακοσμητικό αρχικό.
- Το υπόλοιπο κείμενο, η στοίχιση, οι ύμνοι, το Supabase και οι εικόνες δεν αλλάζουν.
- Ανανεώθηκε η έκδοση στα αρχεία CSS/JS και η προσωρινή μνήμη PWA.

Το ZIP έχει όλα τα αρχεία κατευθείαν στη ρίζα για ανέβασμα στο Netlify.
~~~

### README_V65_NO_ZOOM.txt

[Original note](docs/history/README_V65_NO_ZOOM.txt)

~~~text
Νεανική Σύναξη — v65.1 (Σταθερή φωτογραφία + Απενεργοποίηση page zoom)

Βάση: ακριβώς το αρχείο Neaniki_Synaxi_v65_Stable_Photo(1).zip που ανέβασες.
Αλλαγμένα αρχεία: index.html, style.css, sw.js (μόνο αυτά).

Αλλαγές:
- Viewport κλίμακα 1: minimum-scale=1, maximum-scale=1, user-scalable=no.
- Αποτροπή Safari gesture pinch, multitouch pinch, double-tap zoom σε μη διαδραστικά σημεία.
- Αποτροπή Ctrl+wheel pinch και συνηθισμένων συντομεύσεων zoom στο desktop, όταν επιτρέπεται από τον browser.
- touch-action: pan-x pan-y σε όλη την εφαρμογή, με κανονική κύλιση.
- Ελάχιστο μέγεθος 16px στα πεδία εισαγωγής για αποφυγή αυτόματου focus zoom σε iOS.
- Ανανέωση ονόματος cache service worker για εγκατεστημένη PWA.

Οι προσευχές και η λειτουργία Α+/Α− στις Ρυθμίσεις δεν τροποποιήθηκαν.
Κάποιοι browsers και λειτουργίες προσβασιμότητας μπορούν να παρακάμψουν τον αποκλεισμό zoom.
~~~

### README_V65.txt

[Original note](docs/history/README_V65.txt)

~~~text
ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ — v65
Βάση: πλήρης v64 (αρχείο που χρησιμοποιούσαμε τελευταίο).
ΜΟΝΕΣ ΑΛΛΑΓΕΣ:
1. Καταργήθηκε η αρχική κίνηση ζουμ της φωτογραφίας της αρχικής οθόνης.
2. Στην περιοχή της φωτογραφίας περιορίστηκε η χειρονομία pinch (χωρίς να διακοπεί το κάθετο κύλισμα).
3. Ενημερώθηκαν η έκδοση CSS και η cache του Service Worker.
Δεν άλλαξε καμία προσευχή, ούτε η βάση Supabase, το Admin Panel, οι ηχογραφήσεις, οι εκδηλώσεις, η πλοήγηση ή οι εικόνες.
ΣΗΜΕΙΩΣΗ: Το γενικό zoom του browser/λειτουργικού (λειτουργία προσβασιμότητας) δεν αποκλείεται.
~~~
