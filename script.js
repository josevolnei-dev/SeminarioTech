
// Página inicial: lista, busca e filtra os locais cadastrados.

// Localiza os elementos da página.
const lista = document.getElementById('listaLocais');
const mensagemVazia = document.getElementById('semLocais');
const campoBusca = document.getElementById('campoBusca');
const limparFiltros = document.getElementById('limparFiltros');
const botoesFiltro = document.querySelectorAll('[data-filtro]');

// Guarda o filtro selecionado.
let filtroAtivo = '';


// Carrega os locais armazenados no navegador.
function carregarLocais() {
    try {
        const dados = JSON.parse(localStorage.getItem('rotaLocais') || '[]');

        return Array.isArray(dados) ? dados : [];

    } catch (erro) {
        console.error('Falha ao ler locais:', erro);
        return [];
    }
}


// Cria elementos HTML.
function criarElemento(tag, classe = '', texto) {
    const elemento = document.createElement(tag);

    if (classe) {
        elemento.className = classe;
    }

    if (texto !== undefined) {
        elemento.textContent = texto;
    }

    return elemento;
}


// Abre o formulário com os dados do local para edição.
function editarLocal(id) {
    window.location.href = 'novoLocal.html?editar=' + encodeURIComponent(id);
}


// Exibe os locais cadastrados.
function exibirLocais() {

    const locais = carregarLocais();

    const busca = campoBusca.value
        .trim()
        .toLocaleLowerCase('pt-BR');

    // Mantém o ID original de cada local.
    const resultados = locais.filter(local => {

        const recursos = Array.isArray(local.recursos)
            ? local.recursos
            : [];

        const texto = [
            local.nome,
            local.endereco,
            local.categoria,
            local.descricao,
            ...recursos
        ].join(' ').toLocaleLowerCase('pt-BR');

        const temBusca = texto.includes(busca);

        // Verifica o filtro de acessibilidade.
        const temFiltro = !filtroAtivo || recursos.some(recurso => {

            if (filtroAtivo === 'rampa') {
                return [
                    'Rampa de acesso',
                    'Entrada sem degraus'
                ].includes(recurso);
            }

            if (filtroAtivo === 'banheiro') {
                return recurso === 'Banheiro adaptado';
            }
        });

        return temBusca && temFiltro;
    });


    // Limpa os cartões anteriores.
    lista.replaceChildren();


    // Cria um cartão para cada local encontrado.
    resultados.forEach(local => {

        const card = criarElemento('article', 'local-card');

        // Exibe a foto do estabelecimento.
        if (local.foto) {

            const foto = criarElemento('img', 'foto-local');

            foto.src = local.foto;
            foto.alt = `Foto de ${local.nome || 'estabelecimento'}`;
            foto.loading = 'lazy';

            card.appendChild(foto);
        }


        const corpo = criarElemento('div', 'local-corpo');

        // Nome do estabelecimento.
        corpo.appendChild(
            criarElemento('h3', '', local.nome || 'Local sem nome')
        );

        

        // Endereço.
        corpo.appendChild(
            criarElemento(
                'p',
                '',
                local.endereco || 'Endereço não informado'
            )
        );


        // Avaliação em estrelas.
        const nota = Math.round(
            Math.max(0, Math.min(5, Number(local.avaliacao) || 0))
        );

        const estrelas = criarElemento(
            'p',
            'estrelas',
            '★'.repeat(nota) + '☆'.repeat(5 - nota)
        );

        estrelas.setAttribute(
            'aria-label',
            `Avaliação: ${nota} de 5 estrelas`
        );

        corpo.appendChild(estrelas);


        // Recursos de acessibilidade.
        corpo.appendChild(
            criarElemento('h4', '', 'Recursos de acessibilidade')
        );

        const recursos = Array.isArray(local.recursos)
            ? local.recursos
            : [];

        if (recursos.length > 0) {

            const listaRecursos = criarElemento('ul', 'recursos');

            recursos.forEach(recurso => {

                listaRecursos.appendChild(
                    criarElemento('li', '', recurso)
                );

            });

            corpo.appendChild(listaRecursos);

        } else {

            corpo.appendChild(
                criarElemento('p', '', 'Recursos não informados.')
            );
        }


        // Outros detalhes.
        if (local.descricao) {

            corpo.appendChild(
                criarElemento('p', 'descricao-local', local.descricao)
            );
        }


        // Área dos botões.
        const acoes = criarElemento('div', 'acoes-local');


        // Botão para abrir o Google Maps.
        const mapa = criarElemento(
            'a',
            'botao-mapa',
            'Ver localização no Google Maps'
        );

        mapa.href =
            'https://www.google.com/maps/search/?api=1&query=' +
            encodeURIComponent(local.endereco || '');

        mapa.target = '_blank';
        mapa.rel = 'noopener noreferrer';

        acoes.appendChild(mapa);


        // Botão para editar o local.
        const botaoEditar = criarElemento(
            'button',
            'botao-editar',
            'Editar'
        );

        botaoEditar.type = 'button';

        botaoEditar.addEventListener('click', () => {

            if (!local.id) {
                alert('Este cadastro não possui um identificador. Verifique o cadastro.');
                return;
            }

            editarLocal(local.id);

        });

        acoes.appendChild(botaoEditar);


        // Adiciona os botões ao cartão.
        corpo.appendChild(acoes);

        card.appendChild(corpo);

        lista.appendChild(card);

    });


    // Mensagem quando não existem resultados.
    mensagemVazia.hidden = resultados.length > 0;

    mensagemVazia.textContent = locais.length === 0
        ? 'Nenhum local cadastrado ainda. Seja o primeiro a contribuir!'
        : 'Nenhum estabelecimento corresponde à busca ou ao filtro.';


    // Controla a exibição do botão limpar filtros.
    limparFiltros.hidden = !filtroAtivo && !campoBusca.value;


    // Atualiza o estado dos filtros.
    botoesFiltro.forEach(botao => {

        botao.setAttribute(
            'aria-pressed',
            String(botao.dataset.filtro === filtroAtivo)
        );

    });

}


// Pesquisa enquanto o usuário digita.
campoBusca.addEventListener('input', exibirLocais);


// Ação do formulário de busca.
document.getElementById('formBusca').addEventListener('submit', evento => {

    evento.preventDefault();

    exibirLocais();

    document.getElementById('locais').scrollIntoView({
        behavior: 'smooth'
    });

});


// Ativa e desativa os filtros de acessibilidade.
botoesFiltro.forEach(botao => {

    botao.addEventListener('click', () => {

        filtroAtivo = filtroAtivo === botao.dataset.filtro
            ? ''
            : botao.dataset.filtro;

        exibirLocais();

        document.getElementById('locais').scrollIntoView({
            behavior: 'smooth'
        });

    });

});


// Limpa a pesquisa e os filtros.
limparFiltros.addEventListener('click', () => {

    filtroAtivo = '';

    campoBusca.value = '';

    exibirLocais();

});


// Mostra os locais quando a página inicial é aberta.
exibirLocais();
