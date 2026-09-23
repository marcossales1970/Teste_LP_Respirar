import assert from "node:assert/strict";
import test from "node:test";
import { brandPaths, getBrandCatalog, listBrands, structureKindFor } from "./brand-profile";

const profile = getBrandCatalog().profile;
const tipos = ["alc", "aut", "pro"] as const;

test("loads the brand profile and the installed brands", () => {
  assert.equal(profile.id, "metodo3r");
  assert.ok(listBrands().includes("metodo3r"));
});

test("resolves every path the pipeline writes to", () => {
  const caminhos = brandPaths();

  assert.ok(caminhos.contentRoot.endsWith("conteudo-cassia"));
  assert.ok(caminhos.productionRoot.endsWith("producao"));
  assert.ok(caminhos.calendar.endsWith("13-calendario-lancamento-30-dias.json"));
  assert.ok(caminhos.imagesRoot.includes("images"));
});

test("keeps the profile in step with what the generator reads", () => {
  tipos.forEach((tipo) => {
    assert.ok(profile.captionQuestions[tipo] !== undefined, `captionQuestions sem ${tipo}`);
    assert.ok(profile.closings[tipo]?.text, `closings sem ${tipo}`);
    assert.ok(profile.metrics[tipo]?.length, `metrics sem ${tipo}`);
    (["presenter", "faceless"] as const).forEach((kind) => {
      const variantes = profile.structures[tipo][kind];
      assert.ok(variantes?.length, `structures sem ${tipo}/${kind}`);
      variantes.forEach((variante) => {
        variante.beats.forEach((beat) => {
          assert.ok(profile.visual.sceneBriefs[beat.purpose], `${beat.purpose} sem brief visual`);
          if (kind === "presenter") {
            assert.ok(profile.visual.presenterDirections[beat.purpose], `${beat.purpose} sem direção de cena`);
          }
        });
      });
    });
  });
});

test("maps production mode to delivery format", () => {
  assert.equal(structureKindFor("avatar"), "presenter");
  assert.equal(structureKindFor("agnes_video"), "faceless");
  assert.equal(structureKindFor("static_carousel"), "faceless");
  assert.equal(structureKindFor(undefined), "faceless");
});

test("keeps the closed-vowel spelling of the practice Cássia speaks about", () => {
  // A grafia e a unica alavanca sobre o audio: o sintetizador le o texto que esta aqui.
  // "Iôga" marca a vogal fechada; "Yoga" deixava a leitura em aberto (podendo sair ióga
  // ou a pronuncia inglesa), e a fala de identidade e gravada em todo video com avatar.
  const falado = `${profile.presenter.introduction} ${profile.presenter.credentials}`;

  assert.match(falado, /Iôga e Breathwork/);
  assert.doesNotMatch(falado, /Yoga/);
});
