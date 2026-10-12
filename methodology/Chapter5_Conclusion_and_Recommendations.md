# Chapter 5: Summary, Conclusions, and Recommendations

---

## 5.1 Introduction
This chapter provides the final synthesis of the study. It presents a concise summary of the key findings in relation to the initial research objectives, draws conclusions regarding the effectiveness of blockchain-based evidence management, acknowledges the limitations of the research, and offers practical recommendations for future implementations and studies.

## 5.2 Summary of Findings

This study set out to design and implement a secure, scalable, and privacy-preserving blockchain-based chain of custody system to address the vulnerabilities found in Zambia's traditional digital evidence management procedures. Through rigorous development and testing on the Internet Computer Protocol (ICP), the following key findings emerged:

1.  **Vulnerability of Existing Systems:** The baseline study revealed that the current paper-based and centralized databases utilized in Zambia are highly susceptible to insider tampering, human transcription errors, and a severe lack of transparency.
2.  **Effectiveness of Smart Contract Automation:** The findings reported here shed new light on the utility of smart contracts in forensic workflows. Translating custodial procedures into Motoko smart contracts successfully removed human error and the need for trusted middlemen. The automated two-party transfer system mathematically guaranteed an unbroken, immutable custody chain.
3.  **Scalability through Hybrid Storage:** The results of this study confirm that storing massive multimedia forensic files directly on-chain degrades performance. However, the adopted hybrid model—anchoring off-chain decentralized storage with on-chain cryptographic hashes—proved highly effective, ensuring rapid transaction finality without compromising data integrity.
4.  **Elimination of Miner Dependence:** The data indicated that unlike traditional blockchains (e.g., Ethereum), ICP’s Chain Key Technology provided fast, scalable execution without reliance on proof-of-work miners. Furthermore, the reverse-gas (cycles wallet) model successfully shielded end-users (police and prosecutors) from the burden of purchasing and handling cryptocurrency tokens.

## 5.3 Conclusions

The evidence from this study suggests that the integrity of digital forensic evidence can be profoundly secured by removing the implicit trust placed in centralized administrators. It can be concluded that a decentralized, zero-trust architecture entirely eliminates the insider vulnerabilities that currently plague forensic evidence management.

By leveraging the Internet Computer Protocol, the developed prototype achieved what previous studies struggled with: it provided enterprise-grade scalability and user-friendly WebAuthn authentication while maintaining strict cryptographic immutability. This work contributes to existing knowledge by proving that migrating from centralized, vulnerable databases to automated, decentralized ledgers is not only technically feasible but essential for the future of reliable digital forensics. These results add to the rapidly expanding field of blockchain-based legal technology by demonstrating the practical superiority of the reverse-gas model in public sector deployments.

## 5.4 Limitations of the Study

While this study provides important insights into decentralized chain of custody systems, it is subject to certain limitations:
1.  **Scope of Real-World Deployment:** The scope of this study was limited to controlled local replica and testnet environments. It has not yet been deployed across live, high-traffic police precincts to observe human-computer interaction under high-stress operational conditions.
2.  **Storage Capacity Ceiling:** The prototype currently utilizes canister heap memory to store chunks of files. For a national-scale rollout handling terabytes of video evidence, the system would hit ICP's per-canister memory limits, necessitating advanced stable memory APIs or true off-chain decentralized storage integration.
3.  **Lack of Formal Automated Testing:** The verification of the Motoko smart contracts relied on rigorous manual functional testing and code inspection rather than a formalized, automated unit-testing suite, slightly limiting regression assurance for future code updates.

---

## 5.5 Recommendations

### 5.5.1 Recommendations for System Improvement

Based on the findings, it is recommended that developers and policy-makers consider implementing the following improvements to transition the prototype into a production-ready enterprise solution:
1.  **Integration of Decentralized Storage (IPFS/Arweave):** To handle massive forensic datasets (e.g., full disk images), the system should be upgraded to push large files to a dedicated decentralized storage network, writing only the resulting Content Identifier (CID) and SHA-256 hash to the ICP canister.
2.  **Multi-Signature (Maker-Checker) Custody Transfers:** Policy-makers should consider implementing a secondary co-signature (from an Auditor or Supervisor) into the custody transfer logic before high-sensitivity evidence can legally change hands.
3.  **Automated Retention Expiry:** Utilize ICP's native Timers API to run daily background checks that automatically flag, archive, or digitally "destroy" evidence records that have passed their legally mandated retention period.

### 5.5.2 Recommendations for Future Research

Future investigations are necessary to validate the findings of this study in live environments. Furthermore, future research could fruitfully explore this issue further by focusing on:
1.  **Contextual Identity and Session Fingerprinting:** Research should investigate implementing Forensic-Ready Remote Access Detection (FRRAD), where the system automatically logs the investigator's IP address, MAC address, and device posture alongside the blockchain transaction.
2.  **Cross-Chain Interoperability:** Further research is required to disentangle the complexities of standardizing smart contract protocols to allow this ICP-based system to securely share evidence metadata with international law enforcement agencies operating on different blockchain networks.
3.  **Adversarial and Penetration Testing:** Future studies should subject the architecture to formalized adversarial penetration testing—specifically simulating insider collusion attacks and network-level disruptions—to establish empirical resilience metrics.
