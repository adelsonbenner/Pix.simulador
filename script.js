
let leitor = null;

async function lerQRCode() {
  const reader = document.getElementById("reader");

  if (typeof Html5Qrcode === "undefined") {
    alert("Biblioteca de leitura não carregada. Verifique sua internet.");
    return;
  }

  reader.style.display = "block";

  if (!leitor) {
    leitor = new Html5Qrcode("reader");
  }

  try {
    await leitor.start(
      { facingMode: "environment" },
      {
        fps: 10,
        qrbox: { width: 230, height: 230 }
      },
      async (codigo) => {
        await leitor.stop();
        reader.innerHTML = "";

        const dados = interpretarPix(codigo);

        if (!dados.pix) {
          alert("Este QR Code não foi reconhecido como Pix.");
          return;
        }

        document.getElementById("destinatario").value =
          dados.nome || "Destinatário não identificado";

        document.getElementById("chavePix").value =
          dados.chave || "Não identificada";

        document.getElementById("valorPix").value =
          dados.valor || "";

        alert("QR Code identificado! Você pode editar o valor.");
      }
    );

  } catch (erro) {
    console.error(erro);
    alert("Não foi possível abrir a câmera. Verifique a permissão.");
  }
}

// Leitura dos campos do padrão EMV
function lerCampos(texto) {
  const campos = {};
  let pos = 0;

  while (pos + 4 <= texto.length) {
    const id = texto.substring(pos, pos + 2);
    const tamanho = parseInt(
      texto.substring(pos + 2, pos + 4),
      10
    );

    if (
      isNaN(tamanho) ||
      pos + 4 + tamanho > texto.length
    ) {
      break;
    }

    campos[id] = texto.substring(
      pos + 4,
      pos + 4 + tamanho
    );

    pos += 4 + tamanho;
  }

  return campos;
}

// Identificação dos dados Pix
function interpretarPix(codigo) {
  const campos = lerCampos(codigo);

  const pix =
    campos["00"] === "01" &&
    (campos["01"] === "11" || campos["01"] === "12");

  if (!pix) {
    return { pix: false };
  }

  let chave = "";

  // Campos de dados da conta Pix
  for (let i = 26; i <= 51; i++) {
    const conta = campos[String(i).padStart(2, "0")];

    if (conta) {
      const subcampos = lerCampos(conta);

      if (subcampos["01"]) {
        chave = subcampos["01"];
        break;
      }
    }
  }

  return {
    pix: true,
    nome: campos["59"] || "",
    cidade: campos["60"] || "",
    chave: chave,
    valor: campos["54"] || ""
  };
}

// Simulação de pagamento
function simularPix() {
  const destinatario =
    document.getElementById("destinatario").value;

  const chave =
    document.getElementById("chavePix").value;

  const valor =
    parseFloat(document.getElementById("valorPix").value);

  const resultado =
    document.getElementById("resultado");

  if (!destinatario) {
    alert("Leia um QR Code Pix primeiro!");
    return;
  }

  if (!Number.isFinite(valor) || valor <= 0) {
    alert("Digite um valor válido!");
    return;
  }

  document.getElementById("valor").textContent =
    valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

  resultado.innerHTML = `
    <div style="
      background:#fff8d6;
      padding:20px;
      border-radius:12px;
      border:1px solid #f5c400;
      color:#171717;
    ">
      <h2>✓ PIX CONCLUIDO </h2>

      <p style="margin-top:12px;">
        Destinatário:
        <strong>${escapar(destinatario)}</strong>
      </p>

      <p style="margin-top:8px;">
        Chave Pix:
        ${escapar(chave)}
      </p>

      <h2 style="margin-top:15px;">
        ${valor.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        })}
      </h2>

      <p style="font-size:11px;margin-top:15px;font-weight:bold;">
        COMPROVANTE DE PAGAMENTO
      </p>

      <p style="font-size:11px;">
        NENHUM PAGAMENTO FOI REALIZADO
      </p>

      <button
        onclick="window.print()"
        style="
          background:#171717;
          color:#f5c400;
          margin-top:15px;
        ">
        IMPRIMIR SIMULAÇÃO
      </button>
    </div>
  `;
}

// Proteção contra inserção de HTML
function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}
