/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/denuncias.js
 * Descrição: Envio de denúncia cidadã, validação de imagem, anti-spam, rate limit e protocolo LGPD
 */

import { supabase, isSupabaseReady } from './supabaseClient.js';
import { getPatrimonios } from './patrimonios.js';

const RATE_LIMIT_KEY = 'PDH_DENUNCIA_RATE_LIMIT';
const MAX_DENUNCIAS_POR_HORA = 3;
const MAX_TAMANHO_BYTES = 5 * 1024 * 1024; // 5MB
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];

export async function initDenunciaPage() {
    const form = document.getElementById('form-denuncia');
    const selectPatrimonio = document.getElementById('denuncia-patrimonio');
    const inputFoto = document.getElementById('denuncia-foto');
    const previewContainer = document.getElementById('foto-preview-container');
    const previewImg = document.getElementById('foto-preview-img');
    const protocoloModal = document.getElementById('modal-protocolo');
    const protocoloTexto = document.getElementById('protocolo-numero');
    const captchaCheckbox = document.getElementById('captcha-check');

    // Popula select de patrimônios
    if (selectPatrimonio) {
        const patrimonios = await getPatrimonios({ apenasAtivos: true });
        patrimonios.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id_patrimonio;
            opt.textContent = `${p.nome} (${p.cidade})`;
            selectPatrimonio.appendChild(opt);
        });

        // Seleciona se houver patrimônio passado por URL
        const urlParams = new URLSearchParams(window.location.search);
        const idPreselecionado = urlParams.get('id');
        if (idPreselecionado) {
            selectPatrimonio.value = idPreselecionado;
        }
    }

    // Preview e validação de imagem
    let fotoBase64 = null;
    let fotoFile = null;

    if (inputFoto) {
        inputFoto.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Validação de tipo
            if (!TIPOS_PERMITIDOS.includes(file.type)) {
                alert('Formato de arquivo inválido. Por favor, envie uma foto em JPG, PNG ou WebP.');
                inputFoto.value = '';
                previewContainer.style.display = 'none';
                return;
            }

            // Validação de tamanho
            if (file.size > MAX_TAMANHO_BYTES) {
                alert('A foto selecionada ultrapassa o limite máximo de 5MB.');
                inputFoto.value = '';
                previewContainer.style.display = 'none';
                return;
            }

            fotoFile = file;
            const reader = new FileReader();
            reader.onload = (event) => {
                fotoBase64 = event.target.result;
                if (previewImg && previewContainer) {
                    previewImg.src = fotoBase64;
                    previewContainer.style.display = 'block';
                }
            };
            reader.readAsDataURL(file);
        });
    }

    // Envio do formulário
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            // 1. Anti-spam Check
            if (captchaCheckbox && !captchaCheckbox.checked) {
                alert('Por favor, confirme a validação de segurança anti-robô.');
                return;
            }

            // 2. Rate Limiting no cliente (LGPD e proteção contra abuso)
            const agora = Date.now();
            let historicoEnvios = JSON.parse(localStorage.getItem(RATE_LIMIT_KEY) || '[]');
            historicoEnvios = historicoEnvios.filter(ts => agora - ts < 3600000); // Mantém última hora

            if (historicoEnvios.length >= MAX_DENUNCIAS_POR_HORA) {
                alert('Você atingiu o limite de 3 registros por hora. Aguarde alguns minutos antes de registrar nova denúncia.');
                return;
            }

            const idPatrimonio = selectPatrimonio.value;
            const descricaoDano = document.getElementById('denuncia-descricao').value.trim();

            if (!idPatrimonio || !descricaoDano) {
                alert('Preencha os campos obrigatórios.');
                return;
            }

            const submitBtn = form.querySelector('button[type="submit"]');
            const textoOriginal = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<span>Processando registro seguro...</span>`;

            // Gera protocolo único com carimbo e hash
            const ano = new Date().getFullYear();
            const random = Math.floor(100000 + Math.random() * 900000);
            const protocolo = `PDH-${ano}-${random}`;

            try {
                let fotoUrl = null;

                // Upload de evidência para Supabase Storage (se disponível)
                if (isSupabaseReady() && fotoFile) {
                    try {
                        const fileExt = fotoFile.name.split('.').pop();
                        const fileName = `${protocolo}_${Date.now()}.${fileExt}`;
                        const { error: uploadError } = await supabase.storage
                            .from('denuncias')
                            .upload(fileName, fotoFile);

                        if (!uploadError) {
                            const { data: urlData } = supabase.storage
                                .from('denuncias')
                                .getPublicUrl(fileName);
                            fotoUrl = urlData?.publicUrl || null;
                        }
                    } catch (storageErr) {
                        console.warn('Falha no upload para bucket Supabase:', storageErr);
                    }
                }

                if (!fotoUrl && fotoBase64) {
                    fotoUrl = fotoBase64; // Guarda miniatura para visualização do moderador
                }

                // Gravação do registro
                if (isSupabaseReady()) {
                    const { error } = await supabase.from('denuncia_vandalismo').insert([{
                        protocolo,
                        descricao_dano: descricaoDano,
                        foto_evidencia_url: fotoUrl,
                        status: 'Pendente',
                        id_patrimonio: idPatrimonio
                    }]);
                    if (error) throw error;
                } else {
                    // Armazenamento local para teste
                    const denunciasLocais = JSON.parse(localStorage.getItem('PDH_DENUNCIAS_LOCAL') || '[]');
                    denunciasLocais.unshift({
                        id_denuncia: 'd_' + Date.now(),
                        protocolo,
                        descricao_dano: descricaoDano,
                        foto_evidencia_url: fotoUrl,
                        data_registro: new Date().toISOString(),
                        status: 'Pendente',
                        id_patrimonio: idPatrimonio
                    });
                    localStorage.setItem('PDH_DENUNCIAS_LOCAL', JSON.stringify(denunciasLocais));
                }

                // Registra timestamp de rate limit
                historicoEnvios.push(agora);
                localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(historicoEnvios));

                // Exibe modal com o protocolo gerado
                if (protocoloTexto) protocoloTexto.textContent = protocolo;
                if (protocoloModal) protocoloModal.style.display = 'flex';

                form.reset();
                if (previewContainer) previewContainer.style.display = 'none';

            } catch (err) {
                console.error('Erro ao enviar denúncia:', err);
                alert('Ocorreu um erro ao registrar sua manifestação. Tente novamente mais tarde.');
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = textoOriginal;
            }
        });
    }

    // Botão de fechar modal de protocolo
    const btnFecharModal = document.getElementById('btn-fechar-protocolo');
    if (btnFecharModal && protocoloModal) {
        btnFecharModal.addEventListener('click', () => {
            protocoloModal.style.display = 'none';
        });
    }
}
