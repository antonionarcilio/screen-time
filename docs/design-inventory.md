# Design inventory

Maps every frame of the prototype `prumo.pen` (pen.dev ids) to the phase that implements it.

| Class       | Meaning                                                                                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| foundation  | tokens, shared components and their gallery; built first                                                                                                   |
| redesign    | screen the product already has, restyled to the prototype                                                                                                  |
| new-feature | capability the product does not have yet                                                                                                                   |
| blocking    | the Block flow (see `GLOSSARY.md`); Phase 2, stage 11, needs its own ADR first                                                                             |
| parked      | accounts and sign-in; Phase 2 (stages 11 to 13) per `docs/adr/0003-two-phases-local-first-then-accounts-and-blocking.md` (formerly out of scope, ADR 0001) |
| superseded  | replaced by a newer frame                                                                                                                                  |

Phase: 1 foundation, 2 redesign of existing screens, 3 popup v2, 4 AI analysis, later = unscheduled, none = not planned.
A later issue fills the Issue column of its own rows.

| Node   | Name                                              | Class       | Phase | Issue            |
| ------ | ------------------------------------------------- | ----------- | ----- | ---------------- |
| uQu9m  | Paleta de Cores · Escala de luminância            | foundation  | 1     | #36              |
| TeXld  | Componentes UI                                    | foundation  | 1     | #37 #38          |
| m2WyU1 | Notificações (toasts)                             | foundation  | 1     | #38              |
| D2Nj2  | Sidebar                                           | redesign    | 2     | #41              |
| ngFTc  | Tela Relatorios v3 (novos relatórios)             | redesign    | 2     | #46              |
| mKfCx  | Tela Sites Monitorados                            | redesign    | 2     | #42              |
| ilZqd  | Tela Sites Vazio                                  | redesign    | 2     | #42              |
| M3wovI | Modal Adicionar Site                              | redesign    | 2     | #42              |
| njdMo  | Modal Editar Site                                 | redesign    | 2     | #42              |
| Xpvg7  | Modal Excluir Site                                | redesign    | 2     | #42              |
| W4cg2S | Tela Categorias                                   | redesign    | 2     | #43              |
| u4MD1m | Tela Categorias Vazio                             | redesign    | 2     | #43              |
| F00IV  | Modal Nova Categoria                              | redesign    | 2     | #43              |
| f9jZ2  | Modal Editar Categoria                            | redesign    | 2     | #43              |
| p4eSlW | Modal Excluir Categoria                           | redesign    | 2     | #43              |
| UqAxq  | Tela Limites Diarios                              | redesign    | 2     | #44              |
| zUOBX  | Modal Novo Limite                                 | redesign    | 2     | #44              |
| fvlCG  | Modal Editar Limite                               | redesign    | 2     | #44              |
| smFT5  | Modal Excluir Limite                              | redesign    | 2     | #44              |
| hOlcy  | Página Bloqueada (limite atingido)                | redesign    | 2     | #45              |
| B1XGM  | Tela Descobrir v2 (com variação)                  | redesign    | 2     | #47              |
| c4l5Y  | Tela Configuracoes                                | redesign    | 2     | #48              |
| XqZMV  | Tela Dados                                        | redesign    | 2     |                  |
| I2Ec8  | Modal Exportar Dados                              | redesign    | 2     |                  |
| xdzoU  | Modal Importar Dados                              | redesign    | 2     |                  |
| Dj9z5  | Modal Limpar Dados                                | redesign    | 2     |                  |
| S8znEN | Popup da Extensão (design antigo)                 | superseded  | 3     | #51 (superseded) |
| Kjjrs  | Popup v2 · Limite ativo                           | new-feature | 3     | #51              |
| HKusX  | Popup v2 · Perto de esgotar                       | new-feature | 3     | #51              |
| B6KVeM | Popup v2 · Sem limite                             | new-feature | 3     | #51              |
| Iwp49  | Popup v2 · Não monitorado                         | new-feature | 3     | #51              |
| cXAQo  | Popup v2 · Editando limite                        | new-feature | 3     | #51              |
| WpD2O  | Popup v2 · Aba Limites                            | new-feature | 3     | #51              |
| w6NBP6 | Popup v2 · Limite esgotado (flexível)             | new-feature | 3     | #51              |
| eQo2N  | Popup v2 · Limite esgotado (rígido)               | new-feature | 3     | #51              |
| Uh9yu  | Card "Análise com IA" (dentro de ngFTc)           | new-feature | 4     | #53              |
| vRK5E  | Referência · Mapa dos blocos do prompt (contexto) | new-feature | 4     | #53              |
| OA6Iy  | Body (referência do prompt)                       | new-feature | 4     | #53              |
| bhW7H  | Bloqueios · Passo 1 · Introdução                  | blocking    | later |                  |
| X7Uku  | Bloqueios · Passo 2 · Criar PIN                   | blocking    | later |                  |
| YnrRb  | Bloqueios · Passo 3 · O que bloquear              | blocking    | later |                  |
| PmM2h  | Bloqueios · Passo 3 · Sites específicos           | blocking    | later |                  |
| A5EDz1 | Bloqueios · Passo 4 · Concluído                   | blocking    | later |                  |
| f5mxv7 | Tela Bloqueios                                    | blocking    | later |                  |
| uWSOh  | Tela Bloqueios · Desativado                       | blocking    | later |                  |
| NNoxL  | Tela Bloqueios Recentes                           | blocking    | later |                  |
| SN0Em  | Página Bloqueada · Bloqueios                      | blocking    | later |                  |
| H4zQ9  | Modal Digite o PIN                                | blocking    | later |                  |
| P1N0U  | Modal PIN Incorreto                               | blocking    | later |                  |
| vo0cn  | Modal Muitas Tentativas                           | blocking    | later |                  |
| AU4dE  | Modal Esqueci Meu PIN                             | blocking    | later |                  |
| AdFvW  | Modal Alterar PIN                                 | blocking    | later |                  |
| o938U  | Modal Adicionar Site Bloqueado                    | blocking    | later |                  |
| g5z8W  | Modal Editar Site Bloqueado                       | blocking    | later |                  |
| hCaQg  | Modal Remover Bloqueio                            | blocking    | later |                  |
| JNTo2  | Modal Escolher Categorias                         | blocking    | later |                  |
| jH0HW  | Modal Ajustes Sites Adultos                       | blocking    | later |                  |
| UA0dA  | Modal Desativar Bloqueios                         | blocking    | later |                  |
| W7LSU  | Modal Liberar Temporariamente                     | blocking    | later |                  |
| gUACL  | Popup · Fase 2 · Site bloqueado                   | blocking    | later |                  |
| fILgt  | Popup · Fase 2 · Liberando com PIN                | blocking    | later |                  |
| FQ3Jj  | Popup · Fase 2 · Liberado temporariamente         | blocking    | later |                  |
| W8QAN  | Login (Google)                                    | parked      | none  | #34              |
| t00pe  | Login · Aguardando Google                         | parked      | none  | #34              |
| xYway  | Login · Erro                                      | parked      | none  | #34              |
| qW7jB  | Boas-vindas (primeiro acesso)                     | parked      | none  | #34              |
| RwGlE  | Tela Minha Conta                                  | parked      | none  | #34              |
| gZsWu  | Modal Editar Perfil                               | parked      | none  | #34              |
| FYQU6  | Modal Trocar de Conta                             | parked      | none  | #34              |
| doqLh  | Modal Sair da Conta                               | parked      | none  | #34              |
| M7fl3x | Modal Encerrar Sessão                             | parked      | none  | #34              |
| GK43j  | Modal Revogar Acesso Google                       | parked      | none  | #34              |
| QdYz2  | Modal Exportar Dados da Conta                     | parked      | none  | #34              |
| x6tv7  | Modal Confirmar Identidade                        | parked      | none  | #34              |
| f7n6H  | Modal Excluir Conta                               | parked      | none  | #34              |
| oXxb8  | Modal Sessão Expirada                             | parked      | none  | #34              |
| ssRTq  | Conta Excluída                                    | parked      | none  | #34              |
| y9opv8 | Modo Local · Como funciona                        | parked      | none  | #34              |
| igI04  | Modo Local · Boas-vindas                          | parked      | none  | #34              |
| UDGKg  | Tela Sites · Modo Local                           | parked      | none  | #34              |
| m2CJof | Tela Minha Conta · Modo Local                     | parked      | none  | #34              |
| D9VKM  | Modal Conectar Conta Google                       | parked      | none  | #34              |
| Md5bZ  | Modal Conflito de Dados                           | parked      | none  | #34              |
| jI6hE  | Modal Migrando Dados                              | parked      | none  | #34              |
| VjHdb  | Modal Voltar ao Modo Local                        | parked      | none  | #34              |
