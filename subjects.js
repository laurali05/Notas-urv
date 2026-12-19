const SUBJECTS = [
  {
    id: "edi",
    name: "Electrònica Digital (ED)",
    ects: 6,
    ruleNote: "Media ponderada directa (30% pràctiques + 30% parcial + 40% final). Participació fòrums transversal.",
    secondConvInfo: "2ª Convocatoria: Examen de recuperación según indicaciones de la asignatura.",
    items: [
      { id: "prac", name: "Pràctiques (evaluación continua)", weight: 30, min: 0, hint: "Nota global a final de curso (25+5%)" },
      { id: "parcial", name: "Parcial (3 o 10 nov)", weight: 30, min: 0, hint: "Problema disseny lògic + test + fòrums" },
      { id: "final", name: "Final (16 gen)", weight: 40, min: 0, hint: "Test + Qüestions" }
    ],
    evaluate(scores) {
      return standardEval(this, scores, { capIfMinFailed: null });
    }
  },
  {
    id: "fci",
    name: "Fonaments de Comunicacions I",
    ects: 6,
    ruleNote: "Media directa entre los dos exámenes escritos (sin nota mínima).",
    secondConvInfo: "2ª Convocatoria: Examen escrito único de todo el temario de la asignatura.",
    items: [
      { id: "p1", name: "Parcial 1 (Teoría + Problemas)", weight: 50, min: 0, hint: "Sin mínimo" },
      { id: "p2", name: "Parcial 2 (Teoría + Problemas)", weight: 50, min: 0, hint: "Sin mínimo" }
    ],
    evaluate(scores) {
      return standardEval(this, scores, { capIfMinFailed: null });
    }
  },
  {
    id: "fma",
    name: "Física Mèdica Avançada",
    ects: 3,
    ruleNote: "Mínimo 5 en la Prova Final (70%) para sumar seminaris.",
    secondConvInfo: "2ª Convocatoria: Examen final (70%) donde también debes sacar ≥ 5 para que sumen los seminaris.",
    items: [
      { id: "sem", name: "Seminaris (Cuestionarios Moodle)", weight: 30, min: 0, hint: "Sin mínimo" },
      { id: "fin", name: "Prova mixta final", weight: 70, min: 5, hint: "Mín. 5 obligatorio" }
    ],
    evaluate(scores) {
      const sSem = scores.sem;
      const sFin = scores.fin;
      const hasAll = sSem !== null && sFin !== null;
      const weighted = ((sSem || 0) * 0.3) + ((sFin || 0) * 0.7);

      if (sFin !== null && sFin < 5) {
        return {
          finalGrade: sFin,
          status: "fail",
          badge: "2ª Convocatoria",
          convType: "second",
          convBanner: `⚠️ Hay que ir a 2ª convocatoria. Al sacar < 5 en la prueba final (${sFin.toFixed(2)}), no suman los seminaris.`,
          message: this.secondConvInfo,
          failedItems: ["fin"]
        };
      }

      if (!hasAll) {
        let msg = "";
        if (sSem !== null && sFin === null) {
          const needed = Math.max(5, (5 - sSem * 0.3) / 0.7);
          msg = `Para aprobar necesitas sacar al menos un ${needed.toFixed(2)} en la Prova mixta final.`;
        } else if (sSem === null && sFin !== null) {
          const needed = Math.max(0, (5 - sFin * 0.7) / 0.3);
          if (needed > 10) {
            return {
              finalGrade: weighted,
              status: "fail",
              badge: "2ª Convocatoria",
              convType: "second",
              convBanner: "⚠️ Hay que ir a 2ª convocatoria. Ni con un 10 en Seminaris llegas al 5.0.",
              message: this.secondConvInfo,
              failedItems: []
            };
          }
          msg = `Para aprobar necesitas sacar al menos un ${needed.toFixed(2)} en Seminaris.`;
        } else {
          msg = "Para aprobar necesitas: mínimo 5.00 en la Prova final y media ≥ 5.00.";
        }
        return {
          finalGrade: weighted,
          status: "pending",
          badge: "1ª Conv. viable",
          convType: "viable",
          convBanner: "✅ Todavía se puede aprobar en 1ª convocatoria.",
          message: msg,
          failedItems: []
        };
      }

      const passed = weighted >= 5;
      return {
        finalGrade: weighted,
        status: passed ? "pass" : "fail",
        badge: passed ? "Aprobada (1ª Conv.)" : "2ª Convocatoria",
        convType: passed ? "passed" : "second",
        convBanner: passed
          ? "🎉 ¡Asignatura aprobada en 1ª convocatoria!"
          : "⚠️ Hay que ir a 2ª convocatoria (media < 5.0).",
        message: passed ? "¡Superada!" : this.secondConvInfo,
        failedItems: []
      };
    }
  },
  {
    id: "fisio",
    name: "Fisiopatologia",
    ects: 4.5,
    ruleNote: "Todos los bloques ≥ 5 por separado (parciales 10%, prácticas 20% y síntesis 70%). En el test final fallos restan 0.25.",
    secondConvInfo: "2ª Convocatoria: Solo tendrás que recuperar las partes/competencias suspendidas en 1ª convocatoria.",
    items: [
      { id: "ac", name: "Proves d'avaluació continuada (3 parcials)", weight: 10, min: 5, hint: "Mín. 5" },
      { id: "lab", name: "Pràctiques laboratori (4 seminaris)", weight: 20, min: 5, hint: "Mín. 5 + Asistencia >75%" },
      { id: "sint", name: "Prova de síntesi (Examen global)", weight: 70, min: 5, hint: "Mín. 5 en total" }
    ],
    evaluate(scores) {
      return standardEval(this, scores, { capIfMinFailed: null });
    }
  },
  {
    id: "omiques",
    name: "Tecnologies Òmiques i Tract. Dades",
    ects: 4.5,
    ruleNote: "Media ponderada directa (sin notas mínimas). Prácticas obligatorias pero no evaluables (0%).",
    secondConvInfo: "2ª Convocatoria: Examen único tipo test global de teoría y prácticas.",
    items: [
      { id: "proj", name: "Projecte individual de laboratori", weight: 50, min: 0, hint: "Entrega última sesión" },
      { id: "pres", name: "Presentació en grup (3-4 alum.)", weight: 10, min: 0, hint: "Exposición oral" },
      { id: "tests", name: "Tests setmanals", weight: 20, min: 0, hint: "Seguimiento continuo" },
      { id: "glob", name: "Prova global tipus test", weight: 20, min: 0, hint: "Test final" }
    ],
    evaluate(scores) {
      return standardEval(this, scores, { capIfMinFailed: null });
    }
  },
  {
    id: "tds",
    name: "Tractament Digital de Biosenyals (TDS)",
    ects: 6,
    ruleNote: "Prácticas ≥ 5 por separado Y media de parciales ≥ 5 por separado.",
    secondConvInfo: "2ª Convocatoria: Examen escrito global con todo el temario teórico y práctico.",
    items: [
      { id: "lab_q", name: "Pràctiques: Preguntes al lab", weight: 5, min: 0, hint: "Forma parte del 20% de prácticas" },
      { id: "lab_ex", name: "Pràctiques: Examen final pràctiques", weight: 15, min: 0, hint: "Media lab (5%+15%) debe ser ≥ 5" },
      { id: "p1", name: "Examen Parcial 1", weight: 40, min: 0, hint: "Media P1+P2 debe ser ≥ 5" },
      { id: "p2", name: "Examen Parcial 2", weight: 40, min: 0, hint: "Media P1+P2 debe ser ≥ 5" }
    ],
    evaluate(scores) {
      const { lab_q, lab_ex, p1, p2 } = scores;
      let currentPoints = 0;
      let filledWeight = 0;
      Object.entries(scores).forEach(([k, val]) => {
        if (val !== null) {
          const w = this.items.find(i => i.id === k).weight;
          currentPoints += val * (w / 100);
          filledWeight += w;
        }
      });

      const failedItems = [];
      let warnings = [];

      if (lab_q !== null && lab_ex !== null) {
        const labAvg = (lab_q * 5 + lab_ex * 15) / 20;
        if (labAvg < 5) {
          failedItems.push("lab_q", "lab_ex");
          warnings.push(`Media de prácticas = ${labAvg.toFixed(2)} (< 5.0 obligatorio).`);
        }
      } else if (lab_q === null && lab_ex !== null) {
        if ((50 + lab_ex * 15) / 20 < 5) {
          failedItems.push("lab_ex");
          warnings.push("Imposible llegar al 5.0 de media en prácticas.");
        }
      }

      if (p1 !== null && p2 !== null) {
        const parAvg = (p1 + p2) / 2;
        if (parAvg < 5) {
          failedItems.push("p1", "p2");
          warnings.push(`Media de parciales = ${parAvg.toFixed(2)} (< 5.0 obligatorio).`);
        }
      }

      const remainingWeight = 100 - filledWeight;
      const maxPossible = currentPoints + (remainingWeight / 100) * 10;

      if (warnings.length > 0 || maxPossible < 5) {
        const reason = warnings.length > 0
          ? warnings.join(" ")
          : `Nota máxima alcanzable: ${maxPossible.toFixed(2)} (< 5.0).`;
        return {
          finalGrade: currentPoints,
          status: "fail",
          badge: "2ª Convocatoria",
          convType: "second",
          convBanner: `⚠️ Hay que ir a 2ª convocatoria. ${reason}`,
          message: this.secondConvInfo,
          failedItems
        };
      }

      if (filledWeight < 100) {
        let targets = [];
        if (p1 !== null && p2 === null) {
          const needP2 = Math.max(0, 10 - p1);
          targets.push(`al menos ${needP2.toFixed(2)} en el Parcial 2`);
        } else if (p1 === null && p2 !== null) {
          const needP1 = Math.max(0, 10 - p2);
          targets.push(`al menos ${needP1.toFixed(2)} en el Parcial 1`);
        } else if (p1 === null && p2 === null) {
          targets.push(`media ≥ 5.00 en Parciales`);
        }

        if (lab_q !== null && lab_ex === null) {
          const needLabEx = Math.max(0, (100 - lab_q * 5) / 15);
          targets.push(`al menos ${needLabEx.toFixed(2)} en Examen Pràctiques`);
        } else if (lab_q === null && lab_ex !== null) {
          const needLabQ = Math.max(0, (100 - lab_ex * 15) / 5);
          targets.push(`al menos ${needLabQ.toFixed(2)} en Preguntes Lab`);
        } else if (lab_q === null && lab_ex === null) {
          targets.push(`media ≥ 5.00 en Pràctiques`);
        }

        return {
          finalGrade: currentPoints,
          status: "pending",
          badge: "1ª Conv. viable",
          convType: "viable",
          convBanner: "✅ Todavía se puede aprobar en 1ª convocatoria.",
          message: `Para aprobar necesitas sacar: ${targets.join(" y ")}.`,
          failedItems: []
        };
      }

      return {
        finalGrade: currentPoints,
        status: "pass",
        badge: "Aprobada (1ª Conv.)",
        convType: "passed",
        convBanner: "🎉 ¡Asignatura aprobada en 1ª convocatoria!",
        message: "¡Prácticas y teoría aprobadas por separado!",
        failedItems: []
      };
    }
  },
  {
    id: "xarxes",
    name: "Xarxes de Dades i Internet",
    ects: 6,
    ruleNote: "PT ≥ 5 y PSP ≥ 5 obligatorios · 0.40·PT + 0.20·PSP + 0.20·m(QR) + 0.20·mP(QT) ≥ 5",
    secondConvInfo: "2ª Convocatoria: Solo recuperas los exámenes o prácticas que tengas suspensos (< 5).",
    items: [
      { id: "pt", name: "Parcial Teoría (PT)", weight: 40, min: 5, hint: "Mín. 5 obligatorio" },
      { id: "psp", name: "Parcial Prácticas (PSP)", weight: 20, min: 5, hint: "Mín. 5 obligatorio" },
      { id: "qr", name: "Cuestionarios Prácticas — m(QR)", weight: 20, min: 0, hint: "Sin mínimo" },
      { id: "qt", name: "Cuestionarios Prácticas — mP(QT)", weight: 20, min: 0, hint: "Sin mínimo" }
    ],
    evaluate(scores) {
      return standardEval(this, scores, { capIfMinFailed: 4 });
    }
  }
];