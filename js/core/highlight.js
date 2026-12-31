/* Small tokenizer for ABAP, Dictionary DDL, CDS DDL, CDS DCL and metadata extensions. */
(() => {
  const words = s => new Set(s.trim().split(/\s+/));
  const ABAP = words(`abap_true abap_false add adjacent after and any append appending as ascending assign assigning at authority-check base before begin between by calculate call case catch
    changing check class class-data class-methods clear commit cond constants constructor continue conv corresponding create data default definition delete descending distinct do duplicate duplicates
    else elseif empty end endcase endclass enddo endif endinterface endloop endmethod endtry endwhile entries eq events exception exceptions exit exporting field-symbol field-symbols fields final find first for free from
    ge global group gt hashed having header id if implementation importing in inner index inherited inheriting initial inline insert instance interface interfaces into is itab join key keys le left length let line line_exists line_index lines like
    loop lt method methods mod modify move-corresponding ne new next no not null occurs of offset on optional or order others outer package partially primary private protected public raise raising read receiving redefinition ref reference refresh
    rename replace return returning right rollback rows section select selection self separated set shift short single skip sort sorted source split standard static step super supplied switch table tables testing then throw times to transporting try type types
    unassign union unique up update using value values when where while with without work write xsdbool accepting privileged access decimals sum count min max avg coalesce concat test-mode statics unit resumable cast exact mapping except reduce filter ranges leading partition over rank row_number`);
  const CDS = words(`abstract access accesspolicy action aggregate all and annotate annotation any as asc association aspect authority avg between by case cast coalesce composition contract count cross currency_conversion custom default define desc distinct
    else end entity escape exact except exists expose extend extension filter foreign from function grant group having hierarchy implemented in inherit inherited initial inner interface intersect into is join key left like many max method min mapping
    not null of on one only or order outer parameters parent parameter pfcg_auth preserving privileged projection provider redirected returns right role root select service selection start siblings sum switchable table then to true type union unit_conversion user using value view virtual when where with false directory date period cache`);
  const SQL = words(`and as asc at avg begin between break by call case cast count create csv declare default desc distinct do dummy else elseif end error exists file for from function group having if import in inner inout insert integer into is join language left like limit log
    max min not null nvarchar decimal on or order out outer over partition procedure rank reads return returns round select set sql sqlscript string_agg sum table then top union virtual when where while with data`);
  const wrap = (c, s) => `<span class="t-${c}">${AV.esc(s)}</span>`;
  function tok(src, lang) {
    const abap = lang === 'abap', sql = lang === 'sql';
    const re = abap
      ? /(^[ \t]*\*.*$|"[^\n]*)|(\|(?:[^|\\\n]|\\.)*\||`[^`\n]*`|'(?:[^'\n]|'')*')|(@[A-Za-z_(][\w]*|@)|(<[A-Za-z_]\w*>)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w]*(?:-(?:data|methods|symbols?|check|corresponding))?)|([\s\S])/gm
      : sql ? /(--[^\n]*)|('(?:[^'\n]|'')*'|"[^"\n]*")|(:[A-Za-z_]\w*)|(\?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/gm
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\n]|'')*')|(@<?[A-Za-z][\w.]*)|(#[A-Z_a-z]\w*)|(\b\d+(?:\.\d+)?\b)|(abap\.[a-z0-9_]+|\$[a-z]+\.[A-Za-z0-9_]+|\$?[A-Za-z_][\w]*)|([\s\S])/gm;
    return src.replace(re, (m, com, str, at, spec, num, word) => {
      if (com !== undefined) return wrap('com', m);
      if (str !== undefined) return wrap('str', m);
      if (at !== undefined) return wrap(abap || sql ? 'host' : 'ann', m);
      if (spec !== undefined) return wrap(abap || sql ? 'host' : 'enum', m);
      if (num !== undefined) return wrap('num', m);
      if (word !== undefined) {
        const w = m.toLowerCase();
        if (/^(abap|\$parameters|\$projection|\$session)(\.|$)/.test(w)) return wrap('typ', m);
        if ((abap ? ABAP : sql ? SQL : CDS).has(w) && !(abap && w === 'id')) return wrap('kw', m);
        if (/^(sy|syst)$/.test(w)) return wrap('typ', m);
        return AV.esc(m);
      }
      return AV.esc(m);
    });
  }
  AV.highlight = (src, lang) => tok(src, lang);
  /* Highlight, then cut into lines while keeping multi-line spans valid. */
  AV.highlightLines = (src, lang) => {
    let open = null;
    return tok(src, lang).split('\n').map(l => {
      let line = (open || '') + l;
      const opens = (l.match(/<span/g) || []).length, closes = (l.match(/<\/span>/g) || []).length;
      if (opens > closes) { open = l.match(/<span class="[^"]+">(?!.*<span)/)[0]; line += '</span>'; }
      else if (open && closes > opens) open = null;
      else if (open) line += '</span>';
      return line;
    });
  };
})();
