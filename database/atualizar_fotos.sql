-- ==============================================================================
-- PDH - Portal de Descoberta Historica
-- Atualizacao de Fotografias Reais dos Monumentos (Imagens Locais do Acervo)
-- Execute este script no SQL Editor do Supabase se desejar sincronizar os registros
-- ==============================================================================

UPDATE public.foto SET url_imagem = 'Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000001';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/02_Praca_do_Marco_Zero/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000002';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/03_Instituto_Ricardo_Brennand/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000003';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/04_Museu_Cais_do_Sertao/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000004';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/05_Igreja_da_Madre_de_Deus/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000005';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/06_Ponte_Mauricio_de_Nassau/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000006';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/07_Teatro_de_Santa_Isabel/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000007';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/08_Sinagoga_Kahal_Zur_Israel/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000008';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/09_Se_de_Olinda/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000009';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/10_Mosteiro_Sao_Bento_Olinda/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000010';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/11_Convento_Sao_Francisco_Olinda/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000011';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/12_Casario_Alto_da_Se_Olinda/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000012';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/13_Igreja_Cosme_Damiao_Igarassu/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000013';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/14_Forte_Orange_Itamaraca/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000014';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/15_Forte_Castelo_do_Mar/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000015';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/16_Convento_Santo_Cristo_Ipojuca/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000016';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/17_Igreja_Rosario_Homens_Pretos_Goiana/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000017';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/18_Engenho_Poco_Comprido/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000018';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/19_Casa_Museu_Mestre_Vitalino/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000019';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/20_Castelo_Joao_Capao/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000020';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/21_Theatro_Cinema_Guarany/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000021';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/22_Catedral_Sagrado_Coracao_Petrolina/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000022';
UPDATE public.foto SET url_imagem = 'Imagens_PDH/23_Forte_Nossa_Senhora_dos_Remedios/foto_1.jpg' WHERE id_patrimonio = 'ba000001-0000-0000-0000-000000000023';

SELECT count(*) as total_fotos_atualizadas FROM public.foto WHERE url_imagem LIKE 'Imagens_PDH/%';
