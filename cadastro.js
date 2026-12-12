
// Cadastro, edição e exclusão dos locais do Rota da Inclusão.

const formulario = document.getElementById('formLocal');
const mensagem = document.getElementById('mensagem');
const campoFoto = document.getElementById('foto');
const preview = document.getElementById('previewFoto');
const botaoExcluir = document.getElementById('excluirLocal');

let fotoProcessada = '';
let fotoAtual = '';
let versaoFoto = 0;

// Verifica se o formulário foi aberto para editar um local.
const parametros = new URLSearchParams(window.location.search);
const idEdicao = parametros.get('editar');

// Carrega os locais salvos no navegador.
function carregarLocais() {
    try {
        const dados = JSON.parse(localStorage.getItem('rotaLocais') || '[]');
        return Array.isArray(dados) ? dados : [];
    } catch (erro) {
        console.error('Erro ao carregar locais:', erro);
        return [];
    }
}

// Guarda os locais no navegador.
function salvarLocais(locais) {
    localStorage.setItem('rotaLocais', JSON.stringify(locais));
}

// Processa e comprime a foto.
function prepararFoto(arquivo) {
    return new Promise((resolve, reject) => {
        const tipos = ['image/jpeg', 'image/png', 'image/webp'];

        if (!arquivo || !tipos.includes(arquivo.type)) {
            return reject(new Error('Escolha uma foto JPG, PNG ou WebP.'));
        }

        if (arquivo.size > 8 * 1024 * 1024) {
            return reject(new Error('A foto deve ter até 8 MB.'));
        }

        const leitor = new FileReader();

        leitor.onerror = () => reject(new Error('Não foi possível ler a foto.'));

        leitor.onload = () => {
            const imagem = new Image();

            imagem.onerror = () => reject(new Error('Arquivo de imagem inválido.'));

            imagem.onload = () => {
                const escala = Math.min(
                    1,
                    900 / Math.max(imagem.width, imagem.height)
                );

                const canvas = document.createElement('canvas');

                canvas.width = Math.max(1, Math.round(imagem.width * escala));
                canvas.height = Math.max(1, Math.round(imagem.height * escala));

                const contexto = canvas.getContext('2d');

                if (!contexto) {
                    return reject(new Error('Não foi possível processar a foto.'));
                }

                contexto.fillStyle = '#fff';
                contexto.fillRect(0, 0, canvas.width, canvas.height);

                contexto.drawImage(
                    imagem,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(canvas.toDataURL('image/jpeg', 0.65));
            };

            imagem.src = leitor.result;
        };

        leitor.readAsDataURL(arquivo);
    });
}

// Preenche o formulário com os dados do local escolhido.
function carregarParaEdicao() {
    if (!idEdicao) return;

    const locais = carregarLocais();

    const local = locais.find(item => item.id === idEdicao);

    if (!local) {
        mensagem.textContent = 'Local não encontrado.';
        return;
    }

    formulario.elements.namedItem('nome').value = local.nome || '';
    formulario.elements.namedItem('categoria').value = local.categoria || '';
    formulario.elements.namedItem('endereco').value = local.endereco || '';
    formulario.elements.namedItem('descricao').value = local.descricao || '';
    formulario.elements.namedItem('avaliacao').value = local.avaliacao || '';

    // Marca os recursos de acessibilidade já cadastrados.
    const recursos = Array.isArray(local.recursos) ? local.recursos : [];

    formulario.querySelectorAll('[name="recursos"]').forEach(campo => {
        campo.checked = recursos.includes(campo.value);
    });

    // Mantém a foto que já estava cadastrada.
    fotoAtual = local.foto || '';

    if (fotoAtual) {
        preview.src = fotoAtual;
        preview.hidden = false;
    }

    // Mostra o botão de excluir somente durante a edição.
    botaoExcluir.hidden = false;

    mensagem.textContent = 'Editando cadastro: ' + local.nome;
}

// Processa uma nova foto selecionada.
campoFoto.addEventListener('change', async () => {
    const versaoAtual = ++versaoFoto;

    fotoProcessada = '';
    mensagem.textContent = '';

    const arquivo = campoFoto.files[0];

    if (!arquivo) {
        // Se não escolher outra foto, mantém a foto anterior.
        if (fotoAtual) {
            preview.src = fotoAtual;
            preview.hidden = false;
        } else {
            preview.hidden = true;
        }
        return;
    }

    try {
        const resultado = await prepararFoto(arquivo);

        if (versaoAtual !== versaoFoto) return;

        fotoProcessada = resultado;
        preview.src = resultado;
        preview.hidden = false;

    } catch (erro) {
        if (versaoAtual !== versaoFoto) return;

        campoFoto.value = '';
        mensagem.textContent = erro.message;

        if (fotoAtual) {
            preview.src = fotoAtual;
            preview.hidden = false;
        }
    }
});

// Salva um novo local ou atualiza um local existente.
formulario.addEventListener('submit', async evento => {
    evento.preventDefault();

    const botaoSalvar = formulario.querySelector('[type="submit"]');

    botaoSalvar.disabled = true;
    mensagem.textContent = 'Salvando cadastro...';

    try {
        const dados = new FormData(formulario);
        const locais = carregarLocais();

        let foto = fotoProcessada || fotoAtual;

        // No cadastro novo, a foto é obrigatória.
        if (!foto && campoFoto.files[0]) {
            foto = await prepararFoto(campoFoto.files[0]);
        }

        if (!foto) {
            throw new Error('Selecione uma foto para o local.');
        }

        const endereco = String(dados.get('endereco') || '').trim();

        const informacoes = {
            nome: String(dados.get('nome') || '').trim(),
            categoria: String(dados.get('categoria') || ''),
            endereco: endereco,
            foto: foto,
            recursos: dados.getAll('recursos'),
            descricao: String(dados.get('descricao') || '').trim(),
            avaliacao: Number(dados.get('avaliacao')),
            mapa: 'https://www.google.com/maps/search/?api=1&query='
                + encodeURIComponent(endereco)
        };

        if (!informacoes.nome || !informacoes.endereco) {
            throw new Error('Preencha o nome e o endereço do local.');
        }

        if (idEdicao) {
            // Procura o cadastro que será atualizado.
            const indice = locais.findIndex(item => item.id === idEdicao);

            if (indice === -1) {
                throw new Error('O local que você deseja editar não foi encontrado.');
            }

            // Atualiza os dados sem criar outro cadastro.
            locais[indice] = {
                ...locais[indice],
                ...informacoes,
                dataAtualizacao: new Date().toISOString()
            };

        } else {
            // Cria um novo cadastro.
            locais.push({
                id: crypto.randomUUID(),
                ...informacoes,
                dataCadastro: new Date().toISOString()
            });
        }

        salvarLocais(locais);

        window.location.href = 'index.html#locais';

    } catch (erro) {
        mensagem.textContent = erro.name === 'QuotaExceededError'
            ? 'Espaço do navegador cheio. Tente uma foto menor.'
            : erro.message || 'Não foi possível salvar o cadastro.';

        botaoSalvar.disabled = false;
    }
});

// Exclui o local diretamente pelo formulário de edição.
botaoExcluir.addEventListener('click', () => {
    if (!idEdicao) return;

    const confirmar = confirm(
        'Tem certeza de que deseja excluir este local? Essa ação não poderá ser desfeita.'
    );

    if (!confirmar) return;

    const locais = carregarLocais();

    const atualizados = locais.filter(item => item.id !== idEdicao);

    salvarLocais(atualizados);

    window.location.href = 'index.html#locais';
});

// Ao abrir o formulário, verifica se é cadastro novo ou edição.
if (idEdicao) {
    carregarParaEdicao();
} else {
    botaoExcluir.hidden = true;
}
