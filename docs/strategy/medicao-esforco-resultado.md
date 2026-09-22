# Medição de esforço e resultado

O piloto do Método 3R é o ensaio de estresse de um sistema que vai servir outros profissionais, produtos e serviços. O que se busca não é só o conteúdo dos 30 dias: é a curva de esforço contra resultado, para saber onde a produção é demais, onde é de menos e onde fica o ponto ideal.

Volume sozinho não produz curva. Rodar 60 peças com uma configuração única ensina que foi pesado, não onde está o ótimo. Por isso a medição nasce junto com a produção, e não depois dela.

## O que é medido

Esforço, derivado dos próprios artefatos: revisões do roteiro, renders rejeitados, tempo em cada status, tempo entre a pauta e a publicação, e o saldo da carteira HeyGen no preflight como medida de custo.

Resultado, com as métricas por função editorial definidas em `brands/<id>/profile.json`: alcance, retenção, salvamentos, visitas ao perfil, lead enviado e custo por lead, entre outras.

## Como rodar

```bash
npm run ledger:build     # grava producao/ledger/<item>.json a partir dos artefatos
npm run ledger:report    # imprime a curva agrupada por faixa, função e modo
```

Cada item tem um ledger versionado em `producao/ledger/`. O campo `result` é preenchido à mão com os números da plataforma; o restante é derivado, então regerar o ledger nunca apaga o que o operador registrou.

## Como ler

O relatório agrupa por faixa de esforço, função editorial e modo de produção. A faixa `autoral` indica item com copy escrita especificamente para ele em `producao/copias/`; a faixa `padrao` usa os textos da marca.

A comparação que interessa é entre faixas dentro da mesma função e do mesmo modo, porque só assim a diferença de resultado é atribuível ao esforço, e não ao formato.

## Desenho do experimento

Variar o esforço onde o erro é barato: os itens ALC, de alcance, cujo fracasso custa pouco. Manter AUT e PRO no padrão alto, porque ali o erro custa conversão.

## Limites conhecidos

O cronômetro começa quando a instrumentação entrou: transições anteriores a ela não estão registradas, e o campo `observedSince` marca esse início. O custo de render é um proxy pelo saldo da carteira, não um valor de nota fiscal. E a curva só existe depois que os resultados forem preenchidos: enquanto `result` estiver vazio, o relatório mostra esforço sem resultado.
