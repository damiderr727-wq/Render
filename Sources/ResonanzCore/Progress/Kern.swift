import Foundation

/// Das Ding, das in ihr steckt.
///
/// Cadence ist formlos - der Kern ist der einzige harte Gegenstand an ihr,
/// und er ist der Grund, warum sie ueberhaupt eine Gestalt hat. Er bestimmt
/// zweierlei:
///
///   - **Den Magiestil.** Wie ihr Klang in die Ferne geht: als Dreischlag,
///     als Druckkugel, als Stich.
///   - **Ihre Anlage.** Ein schwerer Kern zieht sie breit und macht sie
///     zaeh, ein spitzer macht sie schnell und duenn.
///
/// Er ist austauschbar. Der Puls ist nur der erste, den sie findet - alles
/// Weitere ist eine Frage dessen, was noch in der Welt liegt.
///
/// **Warum keine Instrumente mehr.** Die Kerne hiessen einmal Stimmgabel,
/// Leier, Trommel, Floete. Das las sich wie eine Kapelle und nahm der Welt
/// ihr Eigenes: eine Trommel kennt jeder, ein Nachbeben nicht. Was in ihr
/// steckt, ist keine Musik, sondern eine ERSCHUETTERUNG - ein Takt, ein
/// Stoss, ein Riss, der weiterlaeuft. Die Namen sagen jetzt, was der Kern
/// TUT, nicht womit man es spielen wuerde.
public enum Kern: String, Codable, Sendable, CaseIterable {
    /// Der Anfang. Ein Schlag, eine Pause, ein Schlag. Mehr kann er nicht.
    case puls
    /// Ausgewogen: drei Stoesse zugleich in die Ferne.
    case dreischlag
    /// Schwer: eine Druckwelle, die durchschlaegt.
    case wucht
    /// Schnell und spitz: sticht und durchschlaegt.
    case splitter
    /// Der Takt selbst. Kein grosser Stoss, sondern lauter kleine, in Reihe.
    case takt
    /// Schwer und weit. Eine Erschuetterung, die nachlaeuft, statt zu treffen.
    case nachbeben
    /// Eine einzige gerade Schwingung, die durch alles hindurchgeht.
    case strang

    /// Wie der Kern frueher hiess. Alte Spielstaende tragen diese Namen noch,
    /// und ein Spielstand darf an einer Umbenennung nicht sterben.
    private static let alteNamen: [String: Kern] = [
        "stimmgabel": .puls,
        "leier": .dreischlag,
        "trommel": .wucht,
        "floete": .splitter,
        "metronom": .takt,
        "glocke": .nachbeben,
        "orgelpfeife": .strang,
    ]

    public init(from decoder: Decoder) throws {
        let roh = try decoder.singleValueContainer().decode(String.self)
        guard let kern = Kern(rawValue: roh) ?? Kern.alteNamen[roh] else {
            throw DecodingError.dataCorrupted(
                .init(codingPath: decoder.codingPath,
                      debugDescription: "Unbekannter Kern: \(roh)"))
        }
        self = kern
    }

    /// Nimmt auch einen alten Namen an - fuer Leveldaten und Spielstaende,
    /// die noch aus der Zeit der Instrumente stammen.
    public init?(name: String) {
        guard let kern = Kern(rawValue: name) ?? Kern.alteNamen[name] else {
            return nil
        }
        self = kern
    }

    public var displayName: String {
        switch self {
        case .puls: return "PULS"
        case .dreischlag: return "DREISCHLAG"
        case .wucht: return "WUCHT"
        case .splitter: return "SPLITTER"
        case .takt: return "TAKT"
        case .nachbeben: return "NACHBEBEN"
        case .strang: return "STRANG"
        }
    }

    public var summary: String {
        switch self {
        case .puls: return "EIN STOSS, EINE PAUSE, EIN STOSS"
        case .dreischlag: return "DREI ZUGLEICH - WEIT UND BREIT"
        case .wucht: return "DRUCKWELLE - LANGSAM, ABER SIE REISST"
        case .splitter: return "STICH - SCHNELL UND DURCHSCHLAGEND"
        case .takt: return "TICKEN - VIELE KLEINE, BILLIGE STOESSE"
        case .nachbeben: return "ERSCHUETTERUNG - LANGSAM, SCHWER, LAEUFT NACH"
        case .strang: return "LANZE - EINE GERADE SCHWINGUNG DURCH ALLES"
        }
    }

    public var loreLine: String {
        switch self {
        case .puls:
            return "ER STECKT IN DIR, SEIT DU AUFGEWACHT BIST. "
                 + "OHNE IHN WAERST DU NUR EIN GERAEUSCH."
        case .dreischlag:
            return "DREI STOESSE ZUGLEICH. KEINER DAVON ALLEIN WAERE ETWAS WERT."
        case .wucht:
            return "SIE SCHLAEGT NICHT AN. SIE SCHLAEGT DURCH."
        case .splitter:
            return "EIN EINZIGER RISS, SO SCHMAL, DASS ER DURCH ALLES PASST."
        case .takt:
            return "ER MISST NICHTS MEHR. ER HAELT NUR NOCH DURCH."
        case .nachbeben:
            return "DAS BEBEN SELBST IST LANGE VORBEI. "
                 + "DER BODEN WEISS ES NOCH NICHT."
        case .strang:
            return "EINMAL GESPANNT UND NIE WIEDER GELOEST. "
                 + "ER KENNT WEITER NUR SEINE EINE SCHWINGUNG."
        }
    }

    /// Wie der Kern die Gestalt formt. Reine Werte, keine Waffe.
    public var modifiers: Modifiers {
        switch self {
        case .puls:
            return .neutral
        case .dreischlag:
            return Modifiers(rangedRange: 1.10, resonanceRegen: 1.10)
        case .wucht:
            // Ein schwerer Kern zieht sie nach unten und haelt sie zusammen.
            return Modifiers(moveSpeed: 0.94, jumpPower: 0.95,
                             cohesion: 1.2, blastForce: 1.25)
        case .splitter:
            // Ein spitzer Kern macht sie schnell und duenn.
            return Modifiers(moveSpeed: 1.10, dashDistance: 1.10,
                             rangedCost: 0.85, cohesion: 0.9)
        case .takt:
            // Er haelt den Takt, also auch ihren: sie fuellt sich schneller.
            return Modifiers(moveSpeed: 1.03, rangedDamage: 0.9,
                             resonanceRegen: 1.35)
        case .nachbeben:
            // Schwer wie ein Kessel. Sie steht fester und springt kuerzer.
            return Modifiers(moveSpeed: 0.90, jumpPower: 0.92,
                             cohesion: 1.25, blastForce: 1.30)
        case .strang:
            // Lang und hohl: er traegt weit und haelt wenig.
            return Modifiers(jumpPower: 1.05, rangedRange: 1.20, cohesion: 0.9)
        }
    }
}
