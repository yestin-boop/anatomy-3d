# 3D model attribution

All skeletal meshes in this app are derived from **BodyParts3D** 4.0,
© The Database Center for Life Science (DBCLS).

- License: **Creative Commons Attribution 4.0 International (CC BY 4.0)**
  (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html — relicensed Feb 2025)
- Source: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
- Cite: Mitsuhashi N. et al., *Nucleic Acids Res.* 2009, PMID 18835852

## Files

| Path | Contents | Provenance |
| --- | --- | --- |
| `thorax.glb` | C7, T1–T12, L1, ribs 1–12, costal cartilages, sternum, diaphragm | AngioView BodyParts3D thorax pack (reference only — not loaded at runtime) |
| `extra/*.glb` | Skull, vertebrae, full rib cage (L/R 1–12), sternum parts, clavicle, scapula, limbs, pelvis, sacrum | Direct from BodyParts3D `isa_BP3D_4.0_obj_99` OBJs → GLB |
| `spine-360.glb` | Merged vertebral column (optional / unused in quiz) | BodyParts3D-derived |

Required credit:

> BodyParts3D, © The Database Center for Life Science, CC BY 4.0

## Frame note (2026-11-07)

Quiz runtime loads **only** `extra/*.glb` (unified BodyParts3D Z-up frame), then applies
`rotation.x = -π/2` so cranial → +Y. The earlier AngioView `thorax.glb` was Y-up/recentered
and is **not** composited at runtime (kept on disk for reference only).

## Rib cage fill (2026-11-07 polish)

Missing ribs 2–6 and 8–11 (L/R) were converted from BodyParts3D `isa_BP3D_4.0_obj_99`
element OBJs (FJ3225–FJ3348) via `obj2gltf`, same coordinate frame as existing
`rib_l1` / `rib_l7` / `rib_l12`. Manifest lists all 24 rib GLBs so the cage reads as full.

## Cervical C3–C6 and deferred-muscle fill (2026-11-12)

Converted from BodyParts3D `isa_BP3D_4.0_obj_99` element OBJs via `obj2gltf`,
same Z-up coordinate frame as the existing extras (no recenter, no pre-rotation).

| GLB | Element ID |
| --- | --- |
| `extra/vertebra_c3.glb` | FJ3161 (FMA12521, C3) |
| `extra/vertebra_c4.glb` | FJ3164 (FMA12522, C4) |
| `extra/vertebra_c5.glb` | FJ3167 (FMA12523, C5) |
| `extra/vertebra_c6.glb` | FJ3170 (FMA12524, C6) |
| `extra/muscles/vastus_int_r.glb` / `vastus_int_l.glb` | FJ1441 / FJ1441M |
| `extra/muscles/iliacus_r.glb` / `iliacus_l.glb` | FJ1422 / FJ1422M |
| `extra/muscles/psoas_maj_r.glb` / `psoas_maj_l.glb` | FJ1431 / FJ1431M |
| `extra/muscles/serratus_ant_r.glb` / `serratus_ant_l.glb` | FJ1459 / FJ1459M |

The hip remains a single os coxae mesh per side (FJ3152 right, FJ3288 left).

## Additional pack muscles (2026-11-13)

Converted from BodyParts3D `isa_BP3D_4.0_obj_99` element OBJs via `obj2gltf`,
same Z-up coordinate frame as the existing extras (no recenter, no pre-rotation).
Left/right follows the pack convention: `FJxxxxM` is left and `FJxxxx` is right,
except neck muscles that use a separate FJ number on each side (no `M` suffix).

| GLB (left / right) | Element IDs (L / R) | Muscle |
| --- | --- | --- |
| `pec_min_l/r` | FJ1456M / FJ1456 | pectoralis minor |
| `subclav_l/r` | FJ1460M / FJ1460 | subclavius |
| `rhomb_maj_l/r` | FJ1536M / FJ1536 | rhomboid major |
| `rhomb_min_l/r` | FJ1537M / FJ1537 | rhomboid minor |
| `lev_scap_l/r` | FJ1532M / FJ1532 | levator scapulae |
| `supra_l/r` | FJ1506M / FJ1506 | supraspinatus |
| `infra_l/r` | FJ1500M / FJ1500 | infraspinatus |
| `subscap_l/r` | FJ1504M / FJ1504 | subscapularis |
| `teres_maj_l/r` | FJ1507M / FJ1507 | teres major |
| `teres_min_l/r` | FJ1508M / FJ1508 | teres minor |
| `serr_post_sup_l/r` | FJ1542M / FJ1542 | serratus posterior superior |
| `serr_post_inf_l/r` | FJ1541M / FJ1541 | serratus posterior inferior |
| `trans_thor_l/r` | FJ1461M / FJ1461 | transversus thoracis |
| `coracobrach_l/r` | FJ1488M / FJ1488 | coracobrachialis |
| `brachialis_l/r` | FJ1486M / FJ1486 | brachialis |
| `brachiorad_l/r` | FJ1487M / FJ1487 | brachioradialis |
| `anconeus_l/r` | FJ1485M / FJ1485 | anconeus |
| `pt_hum_l/r`, `pt_uln_l/r` | FJ1474M / FJ1474, FJ1516M / FJ1516 | pronator teres (humeral, ulnar heads) |
| `pron_quad_l/r` | FJ1503M / FJ1503 | pronator quadratus |
| `fcr_l/r` | FJ1496M / FJ1496 | flexor carpi radialis |
| `fcu_hum_l/r`, `fcu_uln_l/r` | FJ1473M / FJ1473, FJ1518M / FJ1518 | flexor carpi ulnaris (humeral, ulnar heads) |
| `pal_long_l/r` | FJ1502M / FJ1502 | palmaris longus |
| `fds_a_l/r`, `fds_b_l/r` | FJ1475M / FJ1475, FJ1499M / FJ1499 | flexor digitorum superficialis (two parts) |
| `fdp_l/r` | FJ1497M / FJ1497 | flexor digitorum profundus |
| `fpl_l/r` | FJ1498M / FJ1498 | flexor pollicis longus |
| `supinator_l/r` | FJ1505M / FJ1505 | supinator |
| `ecrl_l/r` | FJ1490M / FJ1490 | extensor carpi radialis longus |
| `ecrb_l/r` | FJ1489M / FJ1489 | extensor carpi radialis brevis |
| `ecu_a_l/r`, `ecu_b_l/r` | FJ1472M / FJ1472, FJ1517M / FJ1517 | extensor carpi ulnaris (two parts) |
| `ext_dig_l/r` | FJ1492M / FJ1492 | extensor digitorum |
| `edm_l/r` | FJ1491M / FJ1491 | extensor digiti minimi |
| `ext_ind_l/r` | FJ1493M / FJ1493 | extensor indicis |
| `apl_l/r` | FJ1484M / FJ1484 | abductor pollicis longus |
| `epl_l/r` | FJ1495M / FJ1495 | extensor pollicis longus |
| `epb_l/r` | FJ1494M / FJ1494 | extensor pollicis brevis |
| `glut_med_l/r` | FJ1419M / FJ1419 | gluteus medius |
| `glut_min_l/r` | FJ1420M / FJ1420 | gluteus minimus |
| `tfl_l/r` | FJ1438M / FJ1438 | tensor fasciae latae |
| `sartorius_l/r` | FJ1434M / FJ1434 | sartorius |
| `pectineus_l/r` | FJ1427M / FJ1427 | pectineus |
| `add_long_l/r` | FJ1402M / FJ1402 | adductor longus |
| `add_brev_l/r` | FJ1401M / FJ1401 | adductor brevis |
| `add_mag_l/r` | FJ1403M / FJ1403 | adductor magnus |
| `add_min_l/r` | FJ1404M / FJ1404 | adductor minimus |
| `gracilis_l/r` | FJ1421M / FJ1421 | gracilis |
| `piriformis_l/r` | FJ1428M / FJ1428 | piriformis |
| `obt_int_l/r` | FJ1426M / FJ1426 | obturator internus |
| `obt_ext_l/r` | FJ1425M / FJ1425 | obturator externus |
| `quad_fem_l/r` | FJ1432M / FJ1432 | quadratus femoris |
| `gem_sup_l/r` | FJ1417M / FJ1417 | gemellus superior |
| `gem_inf_l/r` | FJ1416M / FJ1416 | gemellus inferior |
| `plantaris_l/r` | FJ1429M / FJ1429 | plantaris |
| `popliteus_l/r` | FJ1430M / FJ1430 | popliteus |
| `fib_long_l/r` | FJ1410M / FJ1410 | fibularis longus |
| `fib_brev_l/r` | FJ1409M / FJ1409 | fibularis brevis |
| `fib_tert_l/r` | FJ1411M / FJ1411 | fibularis tertius |
| `tib_post_l/r` | FJ1440M / FJ1440 | tibialis posterior |
| `fdl_l/r` | FJ1414M / FJ1414 | flexor digitorum longus |
| `fhl_l/r` | FJ1415M / FJ1415 | flexor hallucis longus |
| `edl_l/r` | FJ1406M / FJ1406 | extensor digitorum longus |
| `ehl_l/r` | FJ1408M / FJ1408 | extensor hallucis longus |
| `scalene_ant_l/r` | FJ1570 / FJ1592 | scalenus anterior |
| `scalene_med_l/r` | FJ1571 / FJ1593 | scalenus medius |
| `scalene_post_l/r` | FJ1572 / FJ1594 | scalenus posterior |
| `sterno_hy_l/r` | FJ1574 / FJ1596 | sternohyoid |
| `sterno_th_l/r` | FJ1575 / FJ1597 | sternothyroid |
| `thyrohyoid_l/r` | FJ1577 / FJ1599 | thyrohyoid |
| `omohyoid_l/r` | FJ1565 / FJ1586 | omohyoid |
| `digastric_ant_l/r`, `digastric_post_l/r`, `digastric_mid_l` | FJ1555 / FJ1556, FJ1578 / FJ1579, FJ1560 (left only) | digastric |
| `mylohyoid_l/r` | FJ1562 / FJ1583 | mylohyoid |
| `stylohyoid_l/r` | FJ1576 / FJ1598 | stylohyoid |
| `geniohyoid_l/r` | FJ1559 / FJ1580 | geniohyoid |
| `platysma_l/r` | FJ1558 / FJ1587 | platysma |
| `longus_colli_inf_l`, `longus_colli_sup_l`, `longus_colli_vert_l` | FJ1557, FJ1600, FJ1601 (left only) | longus colli |
| `longus_cap_l/r` | FJ1561 / FJ1582 | longus capitis |
| `rect_cap_ant_l/r` | FJ1566 / FJ1588 | rectus capitis anterior |
| `rect_cap_lat_l/r` | FJ1569 / FJ1591 | rectus capitis lateralis |
| `rcp_maj_l/r` | FJ1567 / FJ1589 | rectus capitis posterior major |
| `rcp_min_l/r` | FJ1568 / FJ1590 | rectus capitis posterior minor |
| `obl_cap_sup_l/r` | FJ1564 / FJ1585 | obliquus capitis superior |
| `obl_cap_inf_l/r` | FJ1563 / FJ1584 | obliquus capitis inferior |
| `splenius_cap_l/r` | FJ1545M / FJ1545 | splenius capitis |
| `splenius_cerv_l/r` | FJ1546M / FJ1546 | splenius cervicis |
| `ic_cerv_l/r`, `ic_thor_l/r`, `ic_lumb_l/r` | FJ1526M / FJ1526, FJ1528M / FJ1528, FJ1527M / FJ1527 | iliocostalis |
| `longiss_cap_l/r`, `longiss_cerv_l/r`, `longiss_thor_l/r` | FJ1533M / FJ1533, FJ1534M / FJ1534, FJ1535M / FJ1535 | longissimus |
| `spinalis_a_l/r`, `spinalis_thor_l/r` | FJ1543M / FJ1543, FJ1544M / FJ1544 | spinalis (thoracis + an additional unnamed part) |
| `semispin_cap_l/r`, `semispin_cerv_l/r`, `semispin_thor_l/r` | FJ1538M / FJ1538, FJ1539M / FJ1539, FJ1540M / FJ1540 | semispinalis |
| `apb_l/r` | FJ1483M / FJ1483 | abductor pollicis brevis |
| `fpb_l/r`, `fpb_sup_l/r` | FJ1469M / FJ1469, FJ1514M / FJ1514 | flexor pollicis brevis |
| `opp_pol_l/r` | FJ1501M / FJ1501 | opponens pollicis |
| `ap_obl_l/r`, `ap_trans_l/r` | FJ1481M / FJ1481, FJ1515M / FJ1515 | adductor pollicis |
| `adm_hand_l/r` | FJ1466M / FJ1466 | abductor digiti minimi of hand |
| `fdmb_hand_l/r` | FJ1470M / FJ1470 | flexor digiti minimi brevis of hand |
| `odm_hand_l/r` | FJ1482M / FJ1482 | opponens digiti minimi of hand |
| `lumbricals_l/r` | FJ1510M / FJ1510 | lumbricals of hand (combined set) |
| `dors_inteross_l/r` | FJ1509M / FJ1509 | dorsal interossei of hand (combined set) |
| `palm_inteross_l/r` | FJ1511M / FJ1511 | palmar interossei (combined set) |
| `abd_hall_l/r` | FJ1400M / FJ1400 | abductor hallucis |
| `adm_foot_l/r` | FJ1390M / FJ1390 | abductor digiti minimi of foot |
| `fdb_l/r` | FJ1413M / FJ1413 | flexor digitorum brevis |
| `fhb_lat_l/r`, `fhb_med_l/r` | FJ1393M / FJ1393, FJ1396M / FJ1396 | flexor hallucis brevis |
| `fdmb_foot_l/r` | FJ1391M / FJ1391 | flexor digiti minimi brevis of foot |
| `ehb_l/r` | FJ1407M / FJ1407 | extensor hallucis brevis |
| `flex_acc_l/r` | FJ1412M / FJ1412 | flexor accessorius (quadratus plantae) |
| `odm_foot_l/r` | FJ1399M / FJ1399 | opponens digiti minimi of foot |

Those BodyParts3D gaps are partly filled from Z-Anatomy (see below). Still not
in either pack used here at the time of this fill: psoas minor, rotatores (present
in Écorché but not imported), extensor digitorum brevis, palmaris brevis.
Masseter and temporalis were added later in View from Écorché (see below). The hip
remains a single os coxae mesh per side (FJ3152 right, FJ3288 left). There is no
hyoid mesh.

Skipped on purpose (size or scope, not forgotten): external / internal / innermost
intercostals (each side is a 7–9 MB OBJ); levatores costarum; interspinalis and
intertransversarii; foot lumbricals and plantar interossei; pelvic floor / perineal
muscles; facial expression, extra-ocular, pharyngeal, laryngeal, and tongue muscles.

## Cartilage fill (2026-11-13)

Converted from BodyParts3D `isa_BP3D_4.0_obj_99` element OBJs via `obj2gltf`,
same Z-up coordinate frame as the existing extras (no recenter, no pre-rotation).
Runtime still applies `rotation.x = -π/2`. Files live in `extra/cartilage/`.

### Costal cartilages 1–7

| GLB (left / right) | Element IDs (L / R) | Structure |
| --- | --- | --- |
| `costal_l1` / `costal_r1` | FJ3239 / FJ3333 | first costal cartilage |
| `costal_l2` / `costal_r2` | FJ3242 / FJ3335 | second costal cartilage |
| `costal_l3` / `costal_r3` | FJ3245 / FJ3337 | third costal cartilage |
| `costal_l4` / `costal_r4` | FJ3248 / FJ3339 | fourth costal cartilage |
| `costal_l5` / `costal_r5` | FJ3251 / FJ3341 | fifth costal cartilage |
| `costal_l6` / `costal_r6` | FJ3254 / FJ3343 | sixth costal cartilage |
| `costal_l7` / `costal_r7` | FJ3255 / FJ3345 | seventh costal cartilage |

No 8th–10th costal cartilages or costal-margin mesh is in this pack.

### Intervertebral discs

Official names follow the vertebra above (e.g. “intervertebral disk of axis” = C2–C3).

| GLB | Element ID | Label |
| --- | --- | --- |
| `disc_c2_c3` | FJ3202 | C2–C3 (disk of axis) |
| `disc_c3_c4` | FJ3213 | C3–C4 |
| `disc_c4_c5` | FJ3218 | C4–C5 |
| `disc_c5_c6` | FJ3219 | C5–C6 |
| `disc_c6_c7` | FJ3220 | C6–C7 |
| `disc_c7_t1` | FJ3221 | C7–T1 |
| `disc_t1_t2` | FJ3222 | T1–T2 |
| `disc_t2_t3` | FJ3223 | T2–T3 |
| `disc_t3_t4` | FJ3224 | T3–T4 |
| `disc_t4_t5` | FJ3203 | T4–T5 |
| `disc_t5_t6` | FJ3204 | T5–T6 |
| `disc_t6_t7` | FJ3205 | T6–T7 |
| `disc_t7_t8` | FJ3206 | T7–T8 |
| `disc_t8_t9` | FJ3207 | T8–T9 |
| `disc_t9_t10` | FJ3208 | T9–T10 |
| `disc_t10_t11` | FJ3209 | T10–T11 |
| `disc_t11_t12` | FJ3210 | T11–T12 |
| `disc_t12_l1` | FJ3211 | T12–L1 |
| `disc_l1_l2` | FJ3212 | L1–L2 |
| `disc_l2_l3` | FJ3214 | L2–L3 |
| `disc_l3_l4` | FJ3215 | L3–L4 |
| `disc_l4_l5` | FJ3216 | L4–L5 |
| `disc_l5_s1` | FJ3217 | L5–S1 |

FJ3211 is listed only as “intervertebral disk” / “articular disk of symphysis”
(no vertebral level). It is labeled **T12–L1** because its centroid sits between
the T11 disc (FJ3210, z ≈ 1099) and the L1 disc (FJ3212, z ≈ 1040); FJ3211 is
at z ≈ 1070 in the official coordinates.

FMA67396 (“articular disk of symphysis”) is a parent class covering these discs.
There is no pubic symphysis mesh in this pack, and none was invented.

### Nasal and laryngeal cartilages

Included in the same convert pass (all present and small enough).

| GLB | Element ID | Structure |
| --- | --- | --- |
| `nasal_alar_r` / `nasal_alar_l` | FJ2554 / FJ2555 | major alar cartilage |
| `nasal_lateral_r` / `nasal_lateral_l` | FJ2558 / FJ2556 | lateral nasal cartilage |
| `nasal_septal` | FJ2557 | septal nasal cartilage |
| `thyroid_cartilage` | FJ2808 | thyroid cartilage |
| `cricoid` | FJ2440 | cricoid cartilage |
| `arytenoid_l` / `arytenoid_r` | FJ2775 / FJ2792 | arytenoid cartilage |
| `corniculate_l` / `corniculate_r` | FJ2776 / FJ2793 | corniculate cartilage |
| `cuneiform_l` / `cuneiform_r` | FJ2773 / FJ2795 | cuneiform cartilage |
| `epiglottis` | FJ2770 | epiglottis |

FJ2769 is also listed as cricoid cartilage but is a byte-for-byte duplicate of
FJ2440 except for the file-id comment, so only FJ2440 was converted.

Still not in this pack (do not invent): pubic symphysis, costal cartilages 8–10 /
costal margin, menisci, labra, and limb articular cartilage.

## Z-Anatomy trunk fills (2026-11-13)

Latissimus dorsi, rectus abdominis, internal abdominal oblique, transversus
abdominis, quadratus lumborum, and multifidus are **not** in the BodyParts3D
`isa_BP3D_4.0_obj_99` pack. They were added from Z-Anatomy (CC BY-SA 4.0),
itself derived from BodyParts3D. Share-alike applies to these added meshes;
they are not BodyParts3D-only.

### AnatomyScope `zanatomy-fill-r010` (lats, rectus, internal oblique, transversus)

Source: https://anatomyscope.com/models/zanatomy-fill-r010.glb
Licence file: https://anatomyscope.com/models/LICENSE.txt
Z-Anatomy: https://github.com/LluisV/Z-Anatomy

AnatomyScope aligned these four muscles to BodyParts3D coordinates, pushed
surfaces out where deeper BodyParts3D muscles poked through, decimated,
quantized, and meshopt-compressed the file. We decoded that GLB, baked each
node’s translation/scale, and converted from metres, Y-up, +Z anterior into
this app’s BodyParts3D millimetre Z-up frame:

    (x, y, z)_mm = (x_m, −z_m, y_m) × 1000

Runtime still applies `rotation.x = −π/2` only. No second camera frame.

| GLB (left / right) | Structure |
| --- | --- |
| `extra/muscles/lat_l` / `lat_r` | latissimus dorsi |
| `extra/muscles/rectus_abd_l` / `rectus_abd_r` | rectus abdominis |
| `extra/muscles/int_oblique_l` / `int_oblique_r` | internal abdominal oblique |
| `extra/muscles/trans_abd_l` / `trans_abd_r` | transversus abdominis |

Left and right latissimus / rectus each shipped as two primitives in the
source file; those were merged into one mesh per side.

### Écorché (quadratus lumborum, multifidus)

Source: https://github.com/Charleeh/ecorche (`model/ecorche.glb`)
Licence: CC BY-SA 4.0. Credit: BodyParts3D © DBCLS, CC BY 4.0; Z-Anatomy by
Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.

Écorché uses the same metres / Y-up / +Z anterior convention, with a root
scale of 1e-4. The same axis conversion as above was applied, then a rigid
offset measured on shared BodyParts3D landmarks (left and right hip, sternal
body, L1, T12, left 1st and 7th costal cartilages; spread < 0.3 mm) to land
on this pack’s original coordinates:

    subtract (0, 79.3393, 78.1219) mm after the axis conversion

Without that offset, Écorché meshes sit about 79 mm too posterior and 78 mm
too cranial relative to our un-recentered BodyParts3D extras. After the
offset, Écorché’s own latissimus and rectus overlap the AnatomyScope fills
closely; those two were **not** taken from Écorché (AnatomyScope’s copies
were already fitted to this body). Quadratus lumborum and multifidus
(cervicis, thoracis, lumborum) were taken from Écorché and visually checked
against psoas, iliacus, iliocostalis, and the lumbar/cervical vertebrae.

| GLB (left / right) | Structure |
| --- | --- |
| `extra/muscles/ql_l` / `ql_r` | quadratus lumborum |
| `extra/muscles/multifidus_cerv_l/r`, `multifidus_thor_l/r`, `multifidus_lumb_l/r` | multifidus |

### Checked but not added

- **Pubic symphysis, costal cartilages 8–10 / costal margin, menisci, labra:**
  not present as named meshes in Écorché (its 42 cartilages are costal 1–7,
  nasal, the external ear, and the intervertebral discs — the same set we
  already have from BodyParts3D). Not invented.
- **Rotatores:** present in Écorché, skipped (a long combined set, not
  visually reviewed as a clean single muscle).
- **Thoracolumbar fascia and facial muscles:** present in Écorché; out of
  scope for this trunk-muscle fill (fascia is not a muscle; facial expression
  muscles were not part of the missing-trunk brief). Masseter and temporalis
  were later added in View from this source (see below).
- **nqwrc/3d-anatomy** and other CC BY-NC packs were not used.

## Ankle ligaments (2026-11-25)

The BodyParts3D `isa_BP3D_4.0_obj_99` pack used for the skeleton has bones,
muscles, and cartilage only. Anterior talofibular (ATFL) and calcaneofibular
(CFL) ligaments were added from the Open3DModel lower-limb mesh (CC BY-SA 4.0).
The deltoid remains the Z-Anatomy mesh seated on 2026-11-24 (CC BY-SA 4.0,
derived from BodyParts3D). Share-alike applies to the added Open3D meshes and
to the remaining Z-Anatomy deltoid.

### ATFL and CFL (Open3DModel)

Source: the official unmodified lower-limb OBJ, Open3DModel v1.9.0,
https://github.com/AnatomoOrg/anatomo-models/releases/download/v1.9.0/lower-limb-obj.zip
(also published on AnatomyTOOL). Only the right anterior talofibular and
calcaneofibular objects were taken. The left meshes are a sagittal mirror of
those rigidly seated right meshes about x = 0 in this pack’s millimetre Z-up
frame (the lower-limb pack is a right limb). Posterior talofibular ligament
is present in the source but was left out on purpose: the course notes for
this inversion sprain name ATFL and CFL, and the deltoid is the medial
distractor.

Credit: Open3D project, Jan Kooloos, RadboudUMC, Eungyeol Lee, LUMC et al.,
CC BY-SA 4.0.

Fit, into this pack’s millimetre Z-up frame (runtime still only applies
`rotation.x = −π/2` to stand the skeleton up):

    (x, y, z)_mm = (x_m, −z_m, y_m) × 1000
    then scale 1 and a rigid rotation + translation
    Euler XYZ (2.23°, 1.26°, −12.23°), translation (−9.98, −124.88, −87.51) mm

The transform was solved as a scale-locked, malleolus-first rigid
registration of the Open3D right distal fibula, talus, and calcaneus onto
the BodyParts3D right foot. After that packed seat, all-vertex signed
distances on the right ATFL are about 0.3 mm into the fibula and 1.1 mm
into the talus (the talar *end* is 1.0 mm into the talus; the fibular end
sits 1.5 mm outside). The right CFL clips the fibula by about 1.9 mm along
the mid-band, while its closest calcaneal vertex is already 0.8 mm outside;
the calcaneal *end* stands 3.2 mm off. Band lengths are about 33 mm (ATFL,
498 vertices) and 26 mm (CFL, 351 vertices). They are the real Open3D
meshes, not landmark stand-ins or stretched copies.

At runtime the app applies a small rigid display seat to the ATFL and CFL
(a few millimetres and a 1–2° tilt; the left seat is the sagittal mirror of
the right) plus a 1.1 mm display inflate on the ATFL only, so those licensed
ends sit just outside the fibula and talus without rewriting the packed
GLBs. The ATFL inflate is for phone readability: the licensed sheet is only
about 0.2 mm thick. The CFL is already a ~2.4 mm cord and is not inflated.
The CFL calcaneal endpoint is not closed: the mid-band is already ~0.7 mm
from the calcaneus, and a rigid seat cannot pull the far end in without
burying that mid-substance. After the display treatment, all-vertex signed
distances on the right ATFL are about 0.69 mm outside the fibula and 0.63 mm
outside the talus (ends 2.2 mm / 0.82 mm); on the right CFL, 0.69 mm
outside the fibula and 0.71 mm outside the calcaneus (ends 2.2 mm / 4.0 mm).

### Deltoid (Z-Anatomy)

Source file: the joints GLB published by learnanatomy.org, converted from the
Z-Anatomy atlas (`tibionavicular-ligament`, `tibiocalcaneal-ligament`,
`posterior-tibiotalar-ligament`, each left and right). That file also contains
other structures, including some CC BY-NC parts (inner ear, kidney). Only
those three medial names were extracted and merged. It is not a new surface.

Fit, into this pack’s millimetre Z-up frame:

    (x, y, z)_mm = (x_m, −z_m, y_m) × 1000
    then scale 0.97622 and translate (−0.21, −110.32, −80.37) mm

The scale and shift were solved on distal tibia, distal fibula, talus,
calcaneus, and navicular centroids (both sides). Largest landmark error was
6.4 mm (navicular). On this skeleton the tibionavicular part sits nearer the
talar neck than the navicular tuberosity; the tibiocalcaneal and posterior
tibiotalar parts meet the tibia, talus, and calcaneus. Together they stay on
the medial side.

The deltoid is not moved at runtime; a 1.1 mm display inflate is applied for
readability. The tibionavicular shortfall is unchanged (about 12 mm).

| GLB | Structure | Source |
| --- | --- | --- |
| `extra/ligaments/atfl_l` / `atfl_r` | anterior talofibular ligament | Open3DModel |
| `extra/ligaments/cfl_l` / `cfl_r` | calcaneofibular ligament | Open3DModel |
| `extra/ligaments/deltoid_l` / `deltoid_r` | deltoid (tibionavicular + tibiocalcaneal + posterior tibiotalar) | Z-Anatomy |

Licence: ATFL and CFL, CC BY-SA 4.0, Open3D project, Jan Kooloos, RadboudUMC,
Eungyeol Lee, LUMC et al. Deltoid, CC BY-SA 4.0, Z-Anatomy by Gauthier Kervyn;
BodyParts3D © The Database Center for Life Science, CC BY-SA 2.1 Japan; this
derivative CC BY-SA 4.0. The rest of the skeleton remains the BodyParts3D
CC BY 4.0 pack described above.

## View tissue and jaw muscles (2026-11-26)

Added for View only: more seated soft tissue, a Tissue chip that shows or hides
it (the way Cartilage already works), and two jaw muscles that sit on this
skeleton. No new Rehab cases or Sport lessons.

### BodyParts3D (CC BY 4.0)

Converted from `isa_BP3D_4.0_obj_99` element OBJs via `obj2gltf`, same Z-up
millimetre frame as the existing extras (no recenter, no pre-rotation). Runtime
still applies `rotation.x = −π/2`.

| GLB (left / right) | Element IDs (L / R) | Structure |
| --- | --- | --- |
| `extra/tendons/calcaneal_l/r` | FJ1405M / FJ1405 | calcaneal (Achilles) tendon |
| `extra/tissue/it_tract_l/r` | FJ1423M / FJ1423 | iliotibial tract |
| `extra/ligaments/long_plantar_l/r` | FJ1424M / FJ1424 | long plantar ligament |
| `extra/tissue/flex_retinac_l/r` | FJ1471M / FJ1471 | flexor retinaculum of wrist |

The calcaneal tendon’s distal third sits on the posterior calcaneus (vertex-to-vertex
mean 3.64 mm, 86.8% within 5 mm) and its proximal third meets gastrocnemius / soleus
(mean 2.23 mm, 94.9% within 5 mm). The long plantar ligament’s vertices are a mean
3.49 mm from the plantar foot bones (79% within 5 mm), with the calcaneal end nearest
the calcaneus and the distal end nearest the metatarsal bases. The iliotibial tract
and flexor retinaculum are in the same native frame; mid-substance stands off the
femur and the carpal tunnel floor the way those sheets do in life.

### Open3DModel ankle ligaments (CC BY-SA 4.0)

Posterior talofibular (PTFL) and the three distal tibiofibular (syndesmotic)
ligaments were taken from the same official lower-limb OBJ as the packed ATFL
and CFL, and seated with the same documented transform:

    (x, y, z)_mm = (x_m, −z_m, y_m) × 1000
    then scale 1 and a rigid rotation + translation
    Euler XYZ (2.23°, 1.26°, −12.23°), translation (−9.98, −124.88, −87.51) mm

The left meshes are a sagittal mirror about x = 0. Packed GLBs are not rewritten
at runtime; the ATFL/CFL display seats are not applied to these new ligaments.

| GLB | Structure | After the packed seat (unsigned vertex-to-vertex, mm) |
| --- | --- | --- |
| `extra/ligaments/ptfl_l/r` | posterior talofibular ligament | all-vertex mean 3.04, 85.3% within 5 mm; ends 0.28 mm from the fibula and 0.25 mm into the talus |
| `extra/ligaments/aitfl_l/r` | anterior tibiofibular ligament | mean 2.92, 93.9% within 5 mm; fibular end mean 2.43, tibial end mean 3.17 |
| `extra/ligaments/pitfl_l/r` | posterior tibiofibular ligament | mean 2.96, 93.2% within 5 mm; fibular end mean 1.90, proximal mean 2.98 |
| `extra/ligaments/trans_tibfib_l/r` | transverse tibiofibular ligament | mean 2.48, 99.6% within 5 mm; fibular end mean 2.04, tibial end mean 2.75 |

Credit: Open3D project, Jan Kooloos, RadboudUMC, Eungyeol Lee, LUMC et al., CC BY-SA 4.0.

Held from this source in the earlier View-tissue pass, with only the ankle-bone
transform: ACL and PCL did not seat (see the 2026-11-26 hold notes). A later
knee-bone registration is documented below. Open3D’s calcaneal tendon was
measured only as a fallback and was not packed; the BodyParts3D tendon above is
the native-frame seat.


## View ankle, foot, and knee tissue (2026-11-26, later pass)

Further Open3DModel structures from the same official lower-limb OBJ were packed
for View only. No new Rehab cases or Sport lessons. The Ankle Learn/Quiz case
still shows only the original right ATFL, CFL, and named medial deltoid.

### Ankle and foot (mal30_s1)

These use the same documented ATFL/CFL transform as the packed Open3D ankle
ligaments:

    (x, y, z)_mm = (x_m, −z_m, y_m) × 1000
    then scale 1 and a rigid rotation + translation
    Euler XYZ (2.23°, 1.26°, −12.23°), translation (−9.98, −124.88, −87.51) mm

The left meshes are a sagittal mirror about x = 0. Packed GLBs are not rewritten
at runtime; the ATFL/CFL display seats and inflate are not applied to these meshes.

| GLB | Structure | After the packed seat (unsigned vertex-to-vertex, mm) |
| --- | --- | --- |
| `extra/ligaments/spring_l/r` | plantar calcaneonavicular (spring) ligament | mean 3.75, 74.9% within 5 mm; calcaneal end mean 1.42 (100% calcaneus), navicular end mean 2.24 (100% navicular) |
| `extra/ligaments/bifurcate_l/r` | bifurcate ligament | mean 2.00, 100% within 5 mm; shares calcaneus, cuboid, and navicular |
| `extra/ligaments/cervical_talocalc_l/r` | cervical (anterior talocalcaneal) ligament | mean 3.32, 93.6% within 5 mm; calcaneal end mean 1.94, talar end mean 3.50 |
| `extra/ligaments/io_talocalc_l/r` | interosseous talocalcaneal ligament | mean 2.17, 100% within 5 mm; calcaneal end 100% calcaneus, talar end 100% talus |
| `extra/ligaments/dorsal_tmt_l/r` | dorsal tarsometatarsal (Lisfranc) ligaments | mean 2.15, 99.6% within 5 mm |
| `extra/ligaments/plantar_tmt_l/r` | plantar tarsometatarsal (Lisfranc) ligaments | mean 3.47, 82.5% within 5 mm |
| `extra/ligaments/cuneometatarsal_io_l/r` | cuneometatarsal interosseous ligaments | mean 2.71, 100% within 5 mm |
| `extra/tissue/flex_retinac_ankle_l/r` | flexor retinaculum of ankle | ends: tibial mean 2.00 (100% tibia), calcaneal mean 2.76 (100% calcaneus); mid-substance stands off the bones over the tarsal tunnel (all-vertex mean 5.46) |
| `extra/muscles/edb_l/r` | extensor digitorum brevis (View-only muscle) | mean 3.79, 75.1% within 5 mm; origin toward the calcaneus/cuboid, tendons toward toes 2–4 |

Held with this ankle-bone transform, and not packed: plantar aponeurosis (all-vertex
mean 15.65 mm, 9.3% within 5 mm — the sheet floats below the packed sole);
plantar calcaneocuboid / short plantar (mean 4.69, 51.5% within 5 mm, calcaneal
end mean 5.23 and only 28.9% within 5 mm); superior and inferior extensor
retinacula (means 6.97 and 7.64, about 31% within 5 mm); superior and inferior
fibular retinacula (calcaneal end of the superior band about 6 mm; the inferior
band has no fibular share).

### Knee (knee_fem80_tib80)

A new scale-locked rigid registration of the Open3D right distal 80 mm of the
femur and the proximal 80 mm of the tibia onto the packed BodyParts3D equivalents,
same method class as mal30_s1 (PCA initialize, then ICP with scale fixed at 1).
The official mal30_s1 ankle-bone transform was not reused for the knee.

    (x, y, z)_mm = (x_m, −z_m, y_m) × 1000
    then scale 1 and a rigid rotation + translation
    Euler XYZ (−4.27°, 1.34°, −0.53°), translation (−9.15, −143.31, −61.05) mm

Bone-region residuals after this pose: distal femur 80 mm mean 3.02 (86.7% within
5 mm); proximal tibia 80 mm mean 4.36 (69.1% within 5 mm); patella mean 3.42
(88.3% within 5 mm). Whole-bone shaft residuals are larger, as expected when only
the knee ends are registered, and were not used to score the pose.

| GLB | Structure | After the packed seat (unsigned vertex-to-vertex, mm) |
| --- | --- | --- |
| `extra/ligaments/acl_l/r` | anterior cruciate ligament | mean 3.01, 93.9% within 5 mm; tibial end mean 2.37 (100% tibia), femoral end mean 3.37 (100% femur) |
| `extra/ligaments/pcl_l/r` | posterior cruciate ligament | mean 3.36, 82.2% within 5 mm; tibial end mean 3.70 (100% tibia), femoral end mean 2.14 (100% femur) |
| `extra/ligaments/lcl_l/r` | fibular (lateral) collateral ligament | ends: femoral mean 2.44 (100% femur), fibular mean 2.68 (100% fibula); mid-substance is a cord across the joint (all-vertex mean 5.42) |
| `extra/cartilage/med_meniscus_l/r` | medial meniscus (Cartilage chip) | mean 4.14, 70.9% within 5 mm, limited by the proximal-tibia bone residual; sits on the medial plateau |
| `extra/cartilage/lat_meniscus_l/r` | lateral meniscus (Cartilage chip) | mean 3.62, 81.6% within 5 mm |

Held after this knee registration: medial collateral ligament (mean 4.63, 62.0%
within 5 mm; tibial end mean 5.52 and 45.9% within 5 mm); the combined quadriceps
tendon and patellar ligament object (mean 9.37, proximal end 14.85 mm from the
femur); the separate patellar-ligament object (both ends about 5.3–5.4 mm, only
about 50% within 5 mm).

Credit: Open3D project, Jan Kooloos, RadboudUMC, Eungyeol Lee, LUMC et al., CC BY-SA 4.0.

### Écorché jaw muscles (CC BY-SA 4.0)

Masseter (superficial and deep parts) and temporalis are not in the BodyParts3D
`isa_BP3D_4.0_obj_99` pack. They were taken from Écorché (`model/ecorche.glb`),
using the documented Écorché axis conversion and rigid offset already used for
quadratus lumborum and multifidus:

    (x, y, z)_mm = (x_m, −z_m, y_m) × 1000
    then subtract (0, 79.3393, 78.1219) mm

After that conversion, right masseter vertices are a mean 4.52 mm from the packed
mandible / zygomatic / temporal bone (62.6% / 26.2% / 8.4% nearest-bone share).
Right temporalis is a mean 4.01 mm from the packed temporal fossa and coronoid
region (parietal 31.7%, temporal 22.2%, frontal 20.9%, zygomatic 12.7%, mandible 9.0%).
They are View-only (not quiz or Sport lessons).

| GLB (left / right) | Structure |
| --- | --- |
| `extra/muscles/masseter_sup_l/r`, `masseter_deep_l/r` | masseter (superficial and deep parts) |
| `extra/muscles/temporalis_l/r` | temporalis |

Licence: CC BY-SA 4.0. Credit: BodyParts3D © DBCLS, CC BY 4.0; Z-Anatomy by
Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.

## Hip origin footprints (2026-12-04)

Eight hip-muscle origins, both sides (16 meshes), were taken from Z-Anatomy
`Startup.blend` (CC BY-SA 4.0). Evaluated origin patches were exported in the
blend’s own world frame, converted metres × 1000 with the same axes (no Écorché
axis swap), then seated with a per-side rigid registration of Z-Anatomy `Hip bone`
onto the packed BodyParts3D `hip_l` / `hip_r`. Scale stayed 1. Those seated
patches were then closest-point projected onto the packed hip. The files
packed here are single-sided smooth display films. Fourteen are offset 2.4 mm
along the outward normal. Sartorius is a small cap on the anterior superior
iliac spine (~2.0 mm, the underside hook dropped). Gluteus minimus keeps the
official outline, 1.80 mm in the interior tapering to 0.85 mm at the anterior
border. No vertices sit inside the packed bone.
Vertex positions in these GLBs are that millimetre frame, unchanged.
Runtime still applies `rotation.x = −π/2` only. The hip stays one os coxae mesh
per side. These are origin footprints on that bone, not split bone-part solids.

Not packed from the same seat check: rectus femoris and tensor fasciae latae
(right place, buried under the packed surface), and adductor magnus (it sits on
the ischial ramus, not the ischial tuberosity).

| GLB (left / right) | Muscle | Site highlighted |
| --- | --- | --- |
| `extra/attachments/origin_iliacus_l/r` | iliacus | iliac fossa |
| `extra/attachments/origin_bf_long_l/r` | long head of biceps femoris | ischial tuberosity |
| `extra/attachments/origin_semimemb_l/r` | semimembranosus | ischial tuberosity |
| `extra/attachments/origin_semitend_l/r` | semitendinosus | ischial tuberosity |
| `extra/attachments/origin_sartorius_l/r` | sartorius | anterior superior iliac spine (small cap, not a ring around the spine) |
| `extra/attachments/origin_glut_max_l/r` | gluteus maximus | posterior ilium (iliac part only; this patch has no sacral origin) |
| `extra/attachments/origin_glut_med_l/r` | gluteus medius | gluteal surface of ilium |
| `extra/attachments/origin_glut_min_l/r` | gluteus minimus | gluteal surface of ilium (official outline; anterior edge seated closer to the bone) |

Licence: CC BY-SA 4.0. Credit: BodyParts3D © DBCLS, CC BY 4.0; Z-Anatomy by
Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.

## Patellar ligament insertion (2026-12-10)

The patellar ligament insertion on the tibial tuberosity, both sides, is a
Z-Anatomy film (CC BY-SA 4.0) already seated on the packed BodyParts3D tibia
in the app millimetre frame. The packed GLBs keep those vertices. They were
not moved, smoothed, lifted, or recut. Runtime still applies `rotation.x = −π/2`
only. This is an insertion on the tibia, not a split of the tibia and not an
origin.

Not packed: pes anserinus, gastrocnemius, popliteus, plantaris, the
semimembranosus insertion, the quadriceps insertion on the base of the patella,
the patellar ligament origin on the patella apex, the biceps femoris insertion
on the fibular head, the iliotibial tract at Gerdy’s tubercle, and the medial
collateral ligament.

| GLB (left / right) | Structure | Site highlighted |
| --- | --- | --- |
| `extra/attachments/patellar_ligament_i_l/r` | patellar ligament | tibial tuberosity (insertion) |

Licence: CC BY-SA 4.0. Credit: BodyParts3D © DBCLS, CC BY 4.0; Z-Anatomy by
Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.

## Knee and shoulder footprints (2026-12-13)

Seventeen more attachment footprints, both sides (34 meshes), from the same
Z-Anatomy `Startup.blend` (CC BY-SA 4.0) origin (`.ol`/`.or`) and insertion
(`.el`/`.er`) patches as the hip slice. Each patch was exported in the blend's
own world frame, converted metres × 1000 with the same axes, then seated with
a per-bone rigid registration (scale stayed 1) of the Z-Anatomy parent bone
onto the packed BodyParts3D bone. The left side was registered; the right
side uses the mirrored registration, so pairs stay symmetric. The seated
patches were subdivided and closest-point projected onto the packed bone,
then offset 1.6 mm along the outward bone normal. The files packed here are
single-sided smooth display films in the app millimetre frame; runtime still
applies `rotation.x = −π/2` only. Origins paint violet, insertions teal.
No bone was split and no region was painted by hand.

Seat check, patch vertices to packed bone before projection (mean, left):
gastrocnemius medial head 2.7 mm, lateral head 5.9 mm, plantaris 1.8 mm,
patellar ligament origin 0.7 mm, quadriceps insertion 0.8 mm, semitendinosus
insertion 1.2 mm, semimembranosus insertion 1.2 mm, biceps femoris insertion
2.1 mm, popliteus insertion 0.9 mm, supraspinatus origin 0.5 mm,
infraspinatus origin 0.5 mm, teres minor origin 0.3 mm, subscapularis origin
0.4 mm, acromial deltoid origin 0.9 mm, supraspinatus insertion 5.4 mm,
subscapularis insertion 4.0 mm, deltoid insertion 0.2 mm. After projection
every film sits about 1.6 mm off its bone. Three films that still showed a
clear gap or shelf in profile — lateral head of gastrocnemius origin, biceps
femoris insertion, and supraspinatus insertion — were then re-seated with a
local rigid registration of the patch itself onto its packed bone (mean
patch-to-bone distance after: 0.2, 0.6, and 0.3 mm) and a 0.8 mm offset.
Quadriceps femoris insertion (base of patella) and semimembranosus insertion
(medial condyle of tibia) were then re-seated the same way after their side
views still showed a projecting slab / sticking-out islands (mean after:
0.2 and 0.1 mm, 0.8 mm offset). Semitendinosus insertion checked at 1.2 mm,
only slightly off at its lower end, and was left as it was.

Not packed: sartorius and gracilis insertions (their pes anserinus strips
overlap the semitendinosus strip), soleus origin (the Z-Anatomy patch is the
fibular part only, without the tibial soleal line), infraspinatus and teres
minor insertions (their greater-tubercle facets sit under the supraspinatus
patch), teres major origin, the clavicular and spinal deltoid origins, and
the small coracoid, supraglenoid, and infraglenoid origins of
coracobrachialis, long head of biceps brachii, and long head of triceps
brachii. The existing hip origins and the patellar ligament insertion on the
tibial tuberosity were not moved.

| GLB (left / right) | Structure | Site highlighted |
| --- | --- | --- |
| `extra/attachments/origin_gastroc_med_l/r` | medial head of gastrocnemius | medial condyle of femur (origin) |
| `extra/attachments/origin_gastroc_lat_l/r` | lateral head of gastrocnemius | lateral condyle of femur (origin) |
| `extra/attachments/origin_plantaris_l/r` | plantaris | lateral supracondylar line (origin) |
| `extra/attachments/origin_patellar_ligament_l/r` | patellar ligament | apex of patella (origin) |
| `extra/attachments/insertion_quadriceps_l/r` | quadriceps femoris | base of patella (insertion) |
| `extra/attachments/insertion_semitend_l/r` | semitendinosus | pes anserinus (insertion) |
| `extra/attachments/insertion_semimemb_l/r` | semimembranosus | medial condyle of tibia (insertion) |
| `extra/attachments/insertion_bf_l/r` | biceps femoris | head of fibula (insertion) |
| `extra/attachments/insertion_popliteus_l/r` | popliteus | posterior surface of tibia (insertion) |
| `extra/attachments/origin_supraspinatus_l/r` | supraspinatus | supraspinous fossa (origin) |
| `extra/attachments/origin_infraspinatus_l/r` | infraspinatus | infraspinous fossa (origin) |
| `extra/attachments/origin_teres_minor_l/r` | teres minor | lateral border of scapula (origin) |
| `extra/attachments/origin_subscapularis_l/r` | subscapularis | subscapular fossa (origin) |
| `extra/attachments/origin_deltoid_acromial_l/r` | acromial part of deltoid | acromion (origin) |
| `extra/attachments/insertion_supraspinatus_l/r` | supraspinatus | greater tubercle of humerus (insertion) |
| `extra/attachments/insertion_subscapularis_l/r` | subscapularis | lesser tubercle of humerus (insertion) |
| `extra/attachments/insertion_deltoid_l/r` | deltoid | deltoid tuberosity (insertion) |

Licence: CC BY-SA 4.0. Credit: BodyParts3D © DBCLS, CC BY 4.0; Z-Anatomy by
Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.

## Hip, pelvis, and hindfoot ligaments (2026-12-16)

Six more ligaments, both sides, for View only. The supplied right meshes were
already in this pack’s millimetre Z-up frame. They were converted to GLB
without a further rotation, scale, translation, or sculpt. The left mesh of
each pair is a sagittal mirror about x = 0, with triangle winding reversed,
the same construction as the packed left Open3D ligaments (ATFL, spring, ACL,
and the rest of that set). Each left mesh was checked against the left bones.
The attachment ends stayed within a fraction of a millimetre of the right-side
seat, so both sides are packed. No other ligament from that seat check was added.

### Open3DModel (CC BY-SA 4.0)

Posterior talocalcaneal and medial talocalcaneal ligaments, from the same
official lower-limb source as the packed ATFL and CFL. Credit: Open3D project,
Jan Kooloos, RadboudUMC, Eungyeol Lee, LUMC et al., CC BY-SA 4.0.

| GLB (left / right) | Structure |
| --- | --- |
| `extra/ligaments/post_talocalc_l/r` | posterior talocalcaneal ligament |
| `extra/ligaments/med_talocalc_l/r` | medial talocalcaneal ligament |

### Z-Anatomy (CC BY-SA 4.0)

Ischiofemoral ligament, the descending part of the iliofemoral ligament, the
transverse acetabular ligament, and the sacrospinous ligament, from
Z-Anatomy `Startup.blend`, already seated with the right-hip registration used
for the packed hip-origin films. Credit: BodyParts3D © DBCLS, CC BY 4.0;
Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.

| GLB (left / right) | Structure |
| --- | --- |
| `extra/ligaments/ischiofemoral_l/r` | ischiofemoral ligament |
| `extra/ligaments/iliofemoral_desc_l/r` | iliofemoral ligament, descending part |
| `extra/ligaments/trans_acetabular_l/r` | transverse acetabular ligament |
| `extra/ligaments/sacrospinous_l/r` | sacrospinous ligament |

Not packed from that check: dorsal cuneonavicular ligaments, talonavicular,
lateral calcaneocuboid, the bifurcate calcaneonavicular part, dorsal
calcaneocuboid, dorsal cuboideonavicular, dorsal cuneocuboid, plantar
cuneocuboid, dorsal intercuneiform, dorsal metatarsal, a separate anterior
talocalcaneal object, the posterior ligament of the fibular head, the ligament
of the head of the femur, interosseous sacroiliac, and posterior sacroiliac.
Medial collateral ligament, the patellar ligament body, short plantar, plantar
fascia, and the extensor and fibular retinacula stay held. No upper-limb or
spine ligaments were added, and no CC BY-NC source was used.

## Full-body footprints (2026-12-16)

142 more attachment footprints, both sides (284 meshes), from the same
Z-Anatomy `Startup.blend` (CC BY-SA 4.0) origin and insertion patches, seated
with per-bone rigid registration plus a local patch registration onto the
packed BodyParts3D bone, closest-point projection, and a 0.8 mm outward
offset. Violet is origin, teal is insertion. Existing hip, knee, and
shoulder footprints were not moved. Patches whose source labels run opposite
to the textbook origin/insertion (trapezius parts, pectoralis minor,
serratus anterior, scalenes, suboccipital muscles) are labelled by the
textbook attachment. Left out: patches with no packed parent bone (hyoid,
sphenoid, palatine, nasal, costal cartilage, sesamoid, thyroid cartilage),
face muscles and group patches not in the app catalog, patches with no
right-side counterpart, and patches that could not sit flush (obturator
externus origin, tibialis posterior origin, latissimus dorsi scapular
patch, extensor carpi ulnaris triquetral patch).

| GLB (left / right) | Structure | Site highlighted |
| --- | --- | --- |
| `extra/attachments/insertion_abductor_digiti_minimi_of_foot_l/r` | abductor digiti minimi of foot | proximal phalanx of toe 5 (insertion) |
| `extra/attachments/insertion_abductor_digiti_minimi_of_hand_l/r` | abductor digiti minimi of hand | proximal phalanx of little hand (insertion) |
| `extra/attachments/origin_abductor_digiti_minimi_of_hand_l/r` | abductor digiti minimi of hand | pisiform (origin) |
| `extra/attachments/insertion_abductor_hallucis_l/r` | abductor hallucis | proximal phalanx of toe 1 (insertion) |
| `extra/attachments/origin_abductor_hallucis_l/r` | abductor hallucis | calcaneus (origin) |
| `extra/attachments/insertion_abductor_pollicis_longus_l/r` | abductor pollicis longus | metacarpal 1 (insertion) |
| `extra/attachments/origin_abductor_pollicis_longus_l/r` | abductor pollicis longus | radius (origin) |
| `extra/attachments/insertion_adductor_longus_l/r` | adductor longus | femur (insertion) |
| `extra/attachments/origin_adductor_longus_l/r` | adductor longus | hip bone (origin) |
| `extra/attachments/insertion_adductor_magnus_l/r` | adductor magnus | femur (insertion) |
| `extra/attachments/insertion_adductor_pollicis_l/r` | adductor pollicis | capitate (origin) |
| `extra/attachments/insertion_anconeus_l/r` | anconeus | ulna (insertion) |
| `extra/attachments/origin_anconeus_l/r` | anconeus | humerus (origin) |
| `extra/attachments/insertion_anterior_belly_of_digastric_l/r` | anterior belly of digastric | mandible (insertion) |
| `extra/attachments/insertion_ascending_part_of_trapezius_l/r` | descending part of trapezius | occipital bone (origin) |
| `extra/attachments/origin_ascending_part_of_trapezius_l/r` | descending part of trapezius | clavicle (insertion) |
| `extra/attachments/insertion_biceps_brachii_l/r` | biceps brachii | radius (insertion) |
| `extra/attachments/insertion_brachialis_l/r` | brachialis | ulna (insertion) |
| `extra/attachments/origin_brachialis_l/r` | brachialis | humerus (origin) |
| `extra/attachments/insertion_brachioradialis_l/r` | brachioradialis | radius (insertion) |
| `extra/attachments/origin_brachioradialis_l/r` | brachioradialis | humerus (origin) |
| `extra/attachments/origin_clavicular_part_of_deltoid_l/r` | clavicular part of deltoid | clavicle (origin) |
| `extra/attachments/origin_coracobrachialis_l/r` | coracobrachialis | scapula (origin) |
| `extra/attachments/origin_deep_head_of_flexor_pollicis_brevis_l/r` | deep head of flexor pollicis brevis | trapezium (origin) |
| `extra/attachments/origin_descending_part_of_trapezius_l/r` | ascending part of trapezius | scapula (insertion) |
| `extra/attachments/insertion_extensor_carpi_radialis_brevis_l/r` | extensor carpi radialis brevis | metacarpal 3 (insertion) |
| `extra/attachments/insertion_extensor_carpi_radialis_longus_l/r` | extensor carpi radialis longus | metacarpal 2 (insertion) |
| `extra/attachments/origin_extensor_carpi_radialis_longus_l/r` | extensor carpi radialis longus | humerus (origin) |
| `extra/attachments/origin_extensor_carpi_ulnaris_l/r` | extensor carpi ulnaris | ulna (origin) |
| `extra/attachments/insertion_extensor_digitorum_brevis_l/r` | extensor digitorum brevis | middle phalanx of toe 2 (insertion) |
| `extra/attachments/insertion_extensor_digitorum_longus_l/r` | extensor digitorum longus | distal phalanx of toe 2 (insertion) |
| `extra/attachments/origin_extensor_digitorum_longus_l/r` | extensor digitorum longus | tibia (origin) |
| `extra/attachments/insertion_extensor_digitorum_l/r` | extensor digitorum | proximal phalanx of little hand (insertion) |
| `extra/attachments/origin_extensor_hallucis_brevis_l/r` | extensor hallucis brevis | calcaneus (origin) |
| `extra/attachments/insertion_extensor_hallucis_longus_l/r` | extensor hallucis longus | proximal phalanx of toe 1 (insertion) |
| `extra/attachments/origin_extensor_hallucis_longus_l/r` | extensor hallucis longus | fibula (origin) |
| `extra/attachments/insertion_extensor_indicis_l/r` | extensor indicis | distal phalanx of index hand (insertion) |
| `extra/attachments/origin_extensor_indicis_l/r` | extensor indicis | ulna (origin) |
| `extra/attachments/insertion_extensor_pollicis_brevis_l/r` | extensor pollicis brevis | proximal phalanx of thumb hand (insertion) |
| `extra/attachments/origin_extensor_pollicis_brevis_l/r` | extensor pollicis brevis | radius (origin) |
| `extra/attachments/insertion_extensor_pollicis_longus_l/r` | extensor pollicis longus | distal phalanx of thumb hand (insertion) |
| `extra/attachments/origin_extensor_pollicis_longus_l/r` | extensor pollicis longus | ulna (origin) |
| `extra/attachments/origin_external_abdominal_oblique_l/r` | external abdominal oblique | rib 5 (origin) |
| `extra/attachments/insertion_fibularis_brevis_l/r` | fibularis brevis | metatarsal 5 (insertion) |
| `extra/attachments/origin_fibularis_brevis_l/r` | fibularis brevis | fibula (origin) |
| `extra/attachments/origin_fibularis_longus_l/r` | fibularis longus | fibula (origin) |
| `extra/attachments/insertion_fibularis_tertius_l/r` | fibularis tertius | metatarsal 5 (insertion) |
| `extra/attachments/origin_fibularis_tertius_l/r` | fibularis tertius | fibula (origin) |
| `extra/attachments/insertion_flexor_carpi_ulnaris_l/r` | flexor carpi ulnaris | pisiform (insertion) |
| `extra/attachments/insertion_flexor_digiti_minimi_of_foot_l/r` | flexor digiti minimi of foot | proximal phalanx of toe 5 (insertion) |
| `extra/attachments/insertion_flexor_digiti_minimi_of_hand_l/r` | flexor digiti minimi of hand | proximal phalanx of little hand (insertion) |
| `extra/attachments/origin_flexor_digiti_minimi_of_hand_l/r` | flexor digiti minimi of hand | hamate (origin) |
| `extra/attachments/insertion_flexor_digitorum_brevis_l/r` | flexor digitorum brevis | middle phalanx of toe 2 (insertion) |
| `extra/attachments/origin_flexor_digitorum_brevis_l/r` | flexor digitorum brevis | calcaneus (origin) |
| `extra/attachments/insertion_flexor_digitorum_longus_l/r` | flexor digitorum longus | distal phalanx of toe 2 (insertion) |
| `extra/attachments/origin_flexor_digitorum_longus_l/r` | flexor digitorum longus | tibia (origin) |
| `extra/attachments/insertion_flexor_digitorum_profundus_l/r` | flexor digitorum profundus | distal phalanx of little hand (insertion) |
| `extra/attachments/insertion_flexor_digitorum_superficialis_l/r` | flexor digitorum superficialis | middle phalanx of little hand (insertion) |
| `extra/attachments/origin_flexor_digitorum_superficialis_l/r` | flexor digitorum superficialis | radius (origin) |
| `extra/attachments/insertion_flexor_hallucis_longus_l/r` | flexor hallucis longus | distal phalanx of toe 1 (insertion) |
| `extra/attachments/origin_flexor_hallucis_longus_l/r` | flexor hallucis longus | fibula (origin) |
| `extra/attachments/insertion_flexor_pollicis_longus_l/r` | flexor pollicis longus | distal phalanx of thumb hand (insertion) |
| `extra/attachments/origin_flexor_pollicis_longus_l/r` | flexor pollicis longus | ulna (origin) |
| `extra/attachments/origin_geniohyoid_l/r` | geniohyoid | mandible (origin) |
| `extra/attachments/insertion_gluteus_maximus_l/r` | gluteus maximus | femur (insertion) |
| `extra/attachments/insertion_gluteus_medius_l/r` | gluteus medius | femur (insertion) |
| `extra/attachments/origin_gracilis_l/r` | gracilis | hip bone (origin) |
| `extra/attachments/insertion_iliocostalis_colli_l/r` | iliocostalis colli | C4 vertebra (insertion) |
| `extra/attachments/origin_inferior_gemellus_l/r` | inferior gemellus | hip bone (origin) |
| `extra/attachments/origin_internal_abdominal_oblique_l/r` | internal abdominal oblique | rib 12 (origin) |
| `extra/attachments/insertion_lateral_head_of_flexor_hallucis_brevis_l/r` | lateral head of flexor hallucis brevis | proximal phalanx of toe 1 (insertion) |
| `extra/attachments/origin_lateral_head_of_flexor_hallucis_brevis_l/r` | lateral head of flexor hallucis brevis | medial cuneiform (origin) |
| `extra/attachments/origin_lateral_head_of_triceps_brachii_l/r` | lateral head of triceps brachii | humerus (origin) |
| `extra/attachments/origin_latissimus_dorsi_l/r` | latissimus dorsi | hip bone (origin) |
| `extra/attachments/insertion_levator_scapulae_l/r` | levator scapulae | scapula (insertion) |
| `extra/attachments/origin_levator_scapulae_l/r` | levator scapulae | atlas (origin) |
| `extra/attachments/origin_long_head_of_biceps_brachii_l/r` | long head of biceps brachii | scapula (origin) |
| `extra/attachments/origin_long_head_of_triceps_brachii_l/r` | long head of triceps brachii | scapula (origin) |
| `extra/attachments/insertion_longissimus_thoracis_l/r` | longissimus thoracis | L3 vertebra (insertion) |
| `extra/attachments/origin_longus_capitis_l/r` | longus capitis | occipital bone (insertion) |
| `extra/attachments/insertion_masseter_l/r` | masseter | mandible (insertion) |
| `extra/attachments/origin_masseter_l/r` | masseter | zygomatic bone (origin) |
| `extra/attachments/insertion_medial_head_of_flexor_hallucis_brevis_l/r` | medial head of flexor hallucis brevis | proximal phalanx of toe 1 (insertion) |
| `extra/attachments/origin_medial_head_of_triceps_brachii_l/r` | medial head of triceps brachii | humerus (origin) |
| `extra/attachments/origin_mylohyoid_l/r` | mylohyoid | mandible (origin) |
| `extra/attachments/insertion_obliquus_inferior_capitis_l/r` | obliquus inferior capitis | axis (origin) |
| `extra/attachments/origin_obliquus_inferior_capitis_l/r` | obliquus inferior capitis | atlas (insertion) |
| `extra/attachments/origin_obliquus_superior_capitis_l/r` | obliquus superior capitis | occipital bone (insertion) |
| `extra/attachments/origin_obturator_internus_l/r` | obturator internus | hip bone (origin) |
| `extra/attachments/origin_omohyoid_l/r` | omohyoid | scapula (origin) |
| `extra/attachments/origin_pectineus_l/r` | pectineus | hip bone (origin) |
| `extra/attachments/insertion_pectoralis_major_l/r` | pectoralis major | humerus (insertion) |
| `extra/attachments/origin_pectoralis_major_l/r` | pectoralis major | clavicle (origin) |
| `extra/attachments/insertion_pectoralis_minor_l/r` | pectoralis minor | rib 3 (origin) |
| `extra/attachments/origin_pectoralis_minor_l/r` | pectoralis minor | scapula (insertion) |
| `extra/attachments/origin_popliteus_l/r` | popliteus | femur (origin) |
| `extra/attachments/origin_pronator_teres_l/r` | pronator teres | humerus (origin) |
| `extra/attachments/origin_piriformis_l/r` | piriformis | sacrum (origin) |
| `extra/attachments/insertion_pronator_teres_l/r` | pronator teres | radius (insertion) |
| `extra/attachments/insertion_quadratus_femoris_l/r` | quadratus femoris | femur (insertion) |
| `extra/attachments/origin_quadratus_femoris_l/r` | quadratus femoris | hip bone (origin) |
| `extra/attachments/insertion_rectus_anterior_capitis_l/r` | rectus anterior capitis | atlas (origin) |
| `extra/attachments/origin_rectus_anterior_capitis_l/r` | rectus anterior capitis | occipital bone (insertion) |
| `extra/attachments/origin_rectus_lateralis_capitis_l/r` | rectus lateralis capitis | occipital bone (insertion) |
| `extra/attachments/insertion_rectus_posterior_major_capitis_l/r` | rectus posterior major capitis | axis (origin) |
| `extra/attachments/origin_rectus_posterior_major_capitis_l/r` | rectus posterior major capitis | occipital bone (insertion) |
| `extra/attachments/insertion_rectus_posterior_minor_capitis_l/r` | rectus posterior minor capitis | atlas (origin) |
| `extra/attachments/origin_rectus_posterior_minor_capitis_l/r` | rectus posterior minor capitis | occipital bone (insertion) |
| `extra/attachments/insertion_rhomboid_major_l/r` | rhomboid major | scapula (insertion) |
| `extra/attachments/insertion_rhomboid_minor_l/r` | rhomboid minor | scapula (insertion) |
| `extra/attachments/insertion_scalenus_anterior_l/r` | scalenus anterior | C4 vertebra (origin) |
| `extra/attachments/origin_scalenus_anterior_l/r` | scalenus anterior | rib 1 (insertion) |
| `extra/attachments/insertion_scalenus_medius_l/r` | scalenus medius | C6 vertebra (origin) |
| `extra/attachments/origin_scalenus_medius_l/r` | scalenus medius | rib 1 (insertion) |
| `extra/attachments/insertion_scalenus_posterior_l/r` | scalenus posterior | C5 vertebra (origin) |
| `extra/attachments/origin_scapular_spinal_part_of_deltoid_l/r` | scapular spinal part of deltoid | scapula (origin) |
| `extra/attachments/insertion_serratus_anterior_l/r` | serratus anterior | rib 1 (origin) |
| `extra/attachments/origin_serratus_anterior_l/r` | serratus anterior | scapula (insertion) |
| `extra/attachments/insertion_sternocleidomastoid_l/r` | sternocleidomastoid | temporal bone (insertion) |
| `extra/attachments/origin_sternocleidomastoid_l/r` | sternocleidomastoid | manubrium of sternum (origin) |
| `extra/attachments/origin_sternohyoid_l/r` | sternohyoid | clavicle (origin) |
| `extra/attachments/origin_subclavius_l/r` | subclavius | clavicle (origin) |
| `extra/attachments/origin_superior_gemellus_l/r` | superior gemellus | hip bone (origin) |
| `extra/attachments/insertion_supinator_l/r` | supinator | radius (insertion) |
| `extra/attachments/origin_supinator_l/r` | supinator | ulna (origin) |
| `extra/attachments/insertion_temporalis_l/r` | temporalis | mandible (insertion) |
| `extra/attachments/origin_teres_major_l/r` | teres major | scapula (origin) |
| `extra/attachments/insertion_tibialis_anterior_l/r` | tibialis anterior | medial cuneiform (insertion) |
| `extra/attachments/origin_tibialis_anterior_l/r` | tibialis anterior | tibia (origin) |
| `extra/attachments/origin_transverse_part_of_trapezius_l/r` | transverse part of trapezius | scapula (insertion) |
| `extra/attachments/origin_transversus_abdominis_l/r` | transversus abdominis | hip bone (origin) |
| `extra/attachments/origin_transversus_thoracis_l/r` | transversus thoracis | body of sternum (origin) |
| `extra/attachments/insertion_triceps_brachii_l/r` | triceps brachii | ulna (insertion) |
| `extra/attachments/origin_ulnar_head_of_flexor_carpi_ulnaris_l/r` | ulnar head of flexor carpi ulnaris | ulna (origin) |
| `extra/attachments/origin_vastus_intermedius_l/r` | vastus intermedius | femur (origin) |
| `extra/attachments/origin_vastus_lateralis_l/r` | vastus lateralis | femur (origin) |
| `extra/attachments/origin_vastus_medialis_l/r` | vastus medialis | femur (origin) |
| `extra/attachments/origin_opponens_digiti_minimi_of_foot_l/r` | opponens digiti minimi of foot | metatarsal 5 (origin) |
| `extra/attachments/origin_dorsal_interossei_of_hand_l/r` | dorsal interossei of hand | metacarpal 5 (origin) |
| `extra/attachments/origin_opponens_digiti_minimi_of_hand_l/r` | opponens digiti minimi of hand | hamate (origin) |
| `extra/attachments/insertion_spinalis_capitis_l/r` | spinalis capitis | occipital bone (insertion) |
| `extra/attachments/insertion_splenius_colli_l/r` | splenius colli | axis (insertion) |

Licence: CC BY-SA 4.0. Credit: BodyParts3D © DBCLS, CC BY 4.0; Z-Anatomy by
Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.

## Bone landmarks (2026-12-16)

99 named bone landmarks, both sides (198 marker meshes).

Marker discs for inferior angle of scapula, ulnar and radial styloid, deltoid tuberosity, and cuboid tuberosity were re-projected onto the packed BodyParts3D bone surface from Muse's registered centres and faced toward each landmark's anatomical view (2026-12-16 seat fix).
Source: Z-Anatomy `Startup.blend` landmark leader lines (CC BY-SA 4.0),
seated with the same per-bone rigid registration already used for the
Z-Anatomy attachment footprints on the packed BodyParts3D bones (CC BY 4.0).
The leader-line endpoint nearest the bone was projected to the packed bone
surface; where the line stops short, it was extended along its own direction
to the bone, or the symmetric counterpart point was mirrored. Each marker is
a small disc at the source landmark point — it marks the point and does not
claim a painted region. Existing attachment footprints and ligaments were
not moved.

On 2026-12-16 a box-side reseat fixed five markers that failed a normal visual
check (inferior angle of scapula, ulnar and radial styloid processes, deltoid
tuberosity, tuberosity of cuboid bone): the Muse-registered centres were kept,
re-projected onto the packed bone surface, given a 1 mm outward offset with tip
correction so markers at bone extremities do not hang into empty space, and
rebuilt as 5 mm discs facing the outward normal. No new landmark geometry was
invented. Left out: spinous and transverse processes and other vertebral
landmarks (source has only generic text labels, no per-vertebra geometry),
landmarks whose leader line reaches neither packed bone (surgical neck of
humerus, tubercle of scaphoid, hook of hamate, obturator foramen, head and
neck of talus, calcaneal tuberosity, sustentaculum tali, tuberosity of
navicular, mastoid process), and generic surfaces, teeth, ear ossicles and
articular facets not used to find an attachment.

| GLB (left / right) | Landmark | Bone |
| --- | --- | --- |
| `extra/landmarks/landmark_spine_of_scapula_l/r` | spine of scapula | scapula |
| `extra/landmarks/landmark_acromion_l/r` | acromion | scapula |
| `extra/landmarks/landmark_coracoid_process_l/r` | coracoid process | scapula |
| `extra/landmarks/landmark_glenoid_fossa_l/r` | glenoid fossa | scapula |
| `extra/landmarks/landmark_supraglenoid_tubercle_l/r` | supraglenoid tubercle | scapula |
| `extra/landmarks/landmark_infraglenoid_tubercle_l/r` | infraglenoid tubercle | scapula |
| `extra/landmarks/landmark_superior_angle_of_scapula_l/r` | superior angle of scapula | scapula |
| `extra/landmarks/landmark_inferior_angle_of_scapula_l/r` | inferior angle of scapula | scapula |
| `extra/landmarks/landmark_medial_border_of_scapula_l/r` | medial border of scapula | scapula |
| `extra/landmarks/landmark_lateral_border_of_scapula_l/r` | lateral border of scapula | scapula |
| `extra/landmarks/landmark_superior_border_of_scapula_l/r` | superior border of scapula | scapula |
| `extra/landmarks/landmark_supraspinous_fossa_l/r` | supraspinous fossa | scapula |
| `extra/landmarks/landmark_infraspinous_fossa_l/r` | infraspinous fossa | scapula |
| `extra/landmarks/landmark_subscapular_fossa_l/r` | subscapular fossa | scapula |
| `extra/landmarks/landmark_scapular_notch_l/r` | scapular notch | scapula |
| `extra/landmarks/landmark_conoid_tubercle_l/r` | conoid tubercle | clavicle |
| `extra/landmarks/landmark_trapezoid_line_l/r` | trapezoid line | clavicle |
| `extra/landmarks/landmark_acromial_end_l/r` | acromial end | clavicle |
| `extra/landmarks/landmark_sternal_end_l/r` | sternal end | clavicle |
| `extra/landmarks/landmark_head_of_humerus_l/r` | head of humerus | humerus |
| `extra/landmarks/landmark_anatomical_neck_of_humerus_l/r` | anatomical neck of humerus | humerus |
| `extra/landmarks/landmark_greater_tubercle_l/r` | greater tubercle | humerus |
| `extra/landmarks/landmark_lesser_tubercle_l/r` | lesser tubercle | humerus |
| `extra/landmarks/landmark_intertubercular_sulcus_l/r` | intertubercular sulcus | humerus |
| `extra/landmarks/landmark_deltoid_tuberosity_l/r` | deltoid tuberosity | humerus |
| `extra/landmarks/landmark_radial_groove_l/r` | radial groove | humerus |
| `extra/landmarks/landmark_medial_epicondyle_of_humerus_l/r` | medial epicondyle of humerus | humerus |
| `extra/landmarks/landmark_lateral_epicondyle_of_humerus_l/r` | lateral epicondyle of humerus | humerus |
| `extra/landmarks/landmark_capitulum_of_humerus_l/r` | capitulum of humerus | humerus |
| `extra/landmarks/landmark_trochlea_of_humerus_l/r` | trochlea of humerus | humerus |
| `extra/landmarks/landmark_coronoid_fossa_l/r` | coronoid fossa | humerus |
| `extra/landmarks/landmark_radial_fossa_l/r` | radial fossa | humerus |
| `extra/landmarks/landmark_olecranon_fossa_l/r` | olecranon fossa | humerus |
| `extra/landmarks/landmark_medial_supracondylar_ridge_l/r` | medial supracondylar ridge | humerus |
| `extra/landmarks/landmark_lateral_supracondylar_ridge_l/r` | lateral supracondylar ridge | humerus |
| `extra/landmarks/landmark_head_of_radius_l/r` | head of radius | radius |
| `extra/landmarks/landmark_neck_of_radius_l/r` | neck of radius | radius |
| `extra/landmarks/landmark_radial_tuberosity_l/r` | radial tuberosity | radius |
| `extra/landmarks/landmark_radial_styloid_process_l/r` | radial styloid process | radius |
| `extra/landmarks/landmark_dorsal_radial_tubercle_l/r` | dorsal radial tubercle | radius |
| `extra/landmarks/landmark_ulnar_notch_l/r` | ulnar notch | radius |
| `extra/landmarks/landmark_olecranon_l/r` | olecranon | ulna |
| `extra/landmarks/landmark_coronoid_process_of_ulna_l/r` | coronoid process of ulna | ulna |
| `extra/landmarks/landmark_trochlear_notch_l/r` | trochlear notch | ulna |
| `extra/landmarks/landmark_radial_notch_l/r` | radial notch | ulna |
| `extra/landmarks/landmark_head_of_ulna_l/r` | head of ulna | ulna |
| `extra/landmarks/landmark_ulnar_styloid_process_l/r` | ulnar styloid process | ulna |
| `extra/landmarks/landmark_supinator_crest_l/r` | supinator crest | ulna |
| `extra/landmarks/landmark_iliac_crest_l/r` | iliac crest | hip bone |
| `extra/landmarks/landmark_anterior_superior_iliac_spine_l/r` | anterior superior iliac spine | hip bone |
| `extra/landmarks/landmark_anterior_inferior_iliac_spine_l/r` | anterior inferior iliac spine | hip bone |
| `extra/landmarks/landmark_posterior_superior_iliac_spine_l/r` | posterior superior iliac spine | hip bone |
| `extra/landmarks/landmark_posterior_inferior_iliac_spine_l/r` | posterior inferior iliac spine | hip bone |
| `extra/landmarks/landmark_iliac_fossa_l/r` | iliac fossa | hip bone |
| `extra/landmarks/landmark_auricular_surface_of_ilium_l/r` | auricular surface of ilium | hip bone |
| `extra/landmarks/landmark_greater_sciatic_notch_l/r` | greater sciatic notch | hip bone |
| `extra/landmarks/landmark_lesser_sciatic_notch_l/r` | lesser sciatic notch | hip bone |
| `extra/landmarks/landmark_ischial_spine_l/r` | ischial spine | hip bone |
| `extra/landmarks/landmark_ischial_tuberosity_l/r` | ischial tuberosity | hip bone |
| `extra/landmarks/landmark_acetabulum_l/r` | acetabulum | hip bone |
| `extra/landmarks/landmark_pubic_crest_l/r` | pubic crest | hip bone |
| `extra/landmarks/landmark_pubic_tubercle_l/r` | pubic tubercle | hip bone |
| `extra/landmarks/landmark_superior_pubic_ramus_l/r` | superior pubic ramus | hip bone |
| `extra/landmarks/landmark_inferior_pubic_ramus_l/r` | inferior pubic ramus | hip bone |
| `extra/landmarks/landmark_arcuate_line_of_ilium_l/r` | arcuate line of ilium | hip bone |
| `extra/landmarks/landmark_anterior_gluteal_line_l/r` | anterior gluteal line | hip bone |
| `extra/landmarks/landmark_posterior_gluteal_line_l/r` | posterior gluteal line | hip bone |
| `extra/landmarks/landmark_inferior_gluteal_line_l/r` | inferior gluteal line | hip bone |
| `extra/landmarks/landmark_head_of_femur_l/r` | head of femur | femur |
| `extra/landmarks/landmark_neck_of_femur_l/r` | neck of femur | femur |
| `extra/landmarks/landmark_greater_trochanter_l/r` | greater trochanter | femur |
| `extra/landmarks/landmark_lesser_trochanter_l/r` | lesser trochanter | femur |
| `extra/landmarks/landmark_intertrochanteric_line_l/r` | intertrochanteric line | femur |
| `extra/landmarks/landmark_intertrochanteric_crest_l/r` | intertrochanteric crest | femur |
| `extra/landmarks/landmark_linea_aspera_l/r` | linea aspera | femur |
| `extra/landmarks/landmark_gluteal_tuberosity_l/r` | gluteal tuberosity | femur |
| `extra/landmarks/landmark_pectineal_line_of_femur_l/r` | pectineal line of femur | femur |
| `extra/landmarks/landmark_medial_condyle_of_femur_l/r` | medial condyle of femur | femur |
| `extra/landmarks/landmark_lateral_condyle_of_femur_l/r` | lateral condyle of femur | femur |
| `extra/landmarks/landmark_medial_epicondyle_of_femur_l/r` | medial epicondyle of femur | femur |
| `extra/landmarks/landmark_lateral_epicondyle_of_femur_l/r` | lateral epicondyle of femur | femur |
| `extra/landmarks/landmark_adductor_tubercle_l/r` | adductor tubercle | femur |
| `extra/landmarks/landmark_intercondylar_fossa_l/r` | intercondylar fossa | femur |
| `extra/landmarks/landmark_patellar_surface_of_femur_l/r` | patellar surface of femur | femur |
| `extra/landmarks/landmark_popliteal_surface_of_femur_l/r` | popliteal surface of femur | femur |
| `extra/landmarks/landmark_medial_condyle_of_tibia_l/r` | medial condyle of tibia | tibia |
| `extra/landmarks/landmark_lateral_condyle_of_tibia_l/r` | lateral condyle of tibia | tibia |
| `extra/landmarks/landmark_intercondylar_eminence_l/r` | intercondylar eminence | tibia |
| `extra/landmarks/landmark_tibial_tuberosity_l/r` | tibial tuberosity | tibia |
| `extra/landmarks/landmark_soleal_line_l/r` | soleal line | tibia |
| `extra/landmarks/landmark_anterior_border_of_tibia_l/r` | anterior border of tibia | tibia |
| `extra/landmarks/landmark_medial_malleolus_l/r` | medial malleolus | tibia |
| `extra/landmarks/landmark_head_of_fibula_l/r` | head of fibula | fibula |
| `extra/landmarks/landmark_neck_of_fibula_l/r` | neck of fibula | fibula |
| `extra/landmarks/landmark_lateral_malleolus_l/r` | lateral malleolus | fibula |
| `extra/landmarks/landmark_tubercle_of_iliotibial_tract_l/r` | tubercle of iliotibial tract | tibia |
| `extra/landmarks/landmark_trochlea_of_talus_l/r` | trochlea of talus | talus |
| `extra/landmarks/landmark_tuberosity_of_cuboid_bone_l/r` | tuberosity of cuboid bone | cuboid |
| `extra/landmarks/landmark_styloid_process_of_temporal_bone_l/r` | styloid process of temporal bone | temporal bone |

Licence: CC BY-SA 4.0. Credit: BodyParts3D © DBCLS, CC BY 4.0; Z-Anatomy by
Gauthier Kervyn, CC BY-SA 4.0; this derivative CC BY-SA 4.0.
