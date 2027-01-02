import mjml2html from "mjml";

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

export const buildJourneyEmailHtml = async({
  userName = "there",
  subject = "LittleKite Update",
  body = "",
  products = [],
}) => {
  const personalizedBody = (body || "")
    .replace(/\{\{name\}\}/g, userName)
    .replace(/\n/g, "<br/>");

  const productCardsMjml = products
    .slice(0, 3)
    .map((p) => {
      const productUrl = `${CLIENT_URL}/products/${p._id}`;
      const imageUrl =
        p.imageUrl || "https://via.placeholder.com/160x160?text=LittleKite";
      const price = Number(p.price || 0).toLocaleString("en-IN");

      return `
        <mj-section background-color="#f8fafc" padding="12px 20px" border-radius="10px">
          <mj-column width="32%" vertical-align="middle">
            <mj-image
              src="${imageUrl}"
              alt="${p.name}"
              width="120px"
              border-radius="8px"
              padding="0"
            />
          </mj-column>
          <mj-column width="68%" vertical-align="middle" padding-left="16px">
            <mj-text font-size="16px" font-weight="bold" color="#0f172a" padding="0 0 6px 0">
              ${p.name}
            </mj-text>
            <mj-text font-size="15px" font-weight="bold" color="#0d9488" padding="0 0 10px 0">
              ₹${price}
            </mj-text>
            <mj-button
              href="${productUrl}"
              background-color="#0d9488"
              color="#ffffff"
              font-size="13px"
              font-weight="bold"
              border-radius="6px"
              padding="0"
              align="left"
            >
              View Product →
            </mj-button>
          </mj-column>
        </mj-section>
        <mj-spacer height="10px" />
      `;
    })
    .join("");

  const mjmlTemplate = `
    <mjml>
      <mj-head>
        <mj-title>${subject}</mj-title>
        <mj-attributes>
          <mj-all font-family="Arial, sans-serif" />
        </mj-attributes>
      </mj-head>
      <mj-body background-color="#f1f5f9">
        <mj-section background-color="#0d9488" padding="24px 20px">
          <mj-column>
            <mj-text font-size="22px" font-weight="bold" color="#ffffff" align="center">
              LittleKite Store
            </mj-text>
          </mj-column>
        </mj-section>

        <mj-section background-color="#ffffff" padding="24px 24px 12px 24px">
          <mj-column>
            <mj-text font-size="18px" font-weight="bold" color="#0f172a" padding-bottom="12px">
              ${subject}
            </mj-text>
            <mj-text font-size="14px" color="#334155" line-height="1.6" padding-bottom="16px">
              ${personalizedBody}
            </mj-text>
          </mj-column>
        </mj-section>

        ${
          productCardsMjml
            ? `
          <mj-section background-color="#ffffff" padding="0 24px 16px 24px">
            <mj-column>
              <mj-text font-size="13px" font-weight="bold" color="#64748b" text-transform="uppercase" padding="0 0 8px 0">
                Items waiting for you
              </mj-text>
            </mj-column>
          </mj-section>
          ${productCardsMjml}
        `
            : ""
        }

        <mj-section background-color="#ffffff" padding="16px 24px 28px 24px">
          <mj-column>
            <mj-button
              href="${CLIENT_URL}"
              background-color="#0f172a"
              color="#ffffff"
              border-radius="8px"
              font-size="14px"
              font-weight="bold"
            >
              Visit LittleKite Store
            </mj-button>
          </mj-column>
        </mj-section>

        <mj-section padding="16px 20px">
          <mj-column>
            <mj-text font-size="12px" color="#94a3b8" align="center">
              Sent automatically by LittleKite Marketing Automation
            </mj-text>
          </mj-column>
        </mj-section>
      </mj-body>
    </mjml>
  `;

  const { html, errors } = await mjml2html(mjmlTemplate, {
    validationLevel: "soft",
  });
  if (errors?.length) {
    console.warn("[MJML] Template warnings:", errors);
  }
  return html;
};