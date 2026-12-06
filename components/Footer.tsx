import Image  from "next/image";
import Link from "next/link";
import { footerLinks } from "@/constants";

const Footer = () => {
  return (
    <footer className="flex flex-col text-black-100 mt-24 border-t border-gray-100 bg-gradient-to-b from-primary-blue-100/60 to-white">
      <div className="flex max-md:flex-col flex-wrap justify-between gap-5 sm:px-16 px-6 py-10">
        <div className="flex flex-col justify-start items-start gap-6">
          <Image src="/logo.svg" alt="logo" width={118} height={18} className="object-contain">
          </Image>
          <p className="text-base text-gray-700">
              CarHub {new Date().getFullYear()} <br />
              Todos los derechos reservados &copy;
            </p>
        </div>
        <div className="footer__links">
            {footerLinks.map((link) => (
              <div key={link.title} className="footer__link">
                <h3 className="font-bold">{link.title}</h3>
                {link.links.map((item) =>(
                  <Link 
                   key={item.title}
                   href={item.url}
                   className="text-gray-500 hover:text-primary-blue hover:translate-x-1 transition-all duration-200 w-fit"
                  >
                  {item.title}
                  </Link>
                ))}
              </div>
            ))}
        </div>
        </div>
        <div className="flex justify-between items-center flex-wrap mt-10 border-t border-gray-100 sm:px-16 px-6 py-10">
                  <p className="text-sm text-grey">© {new Date().getFullYear()} CarHub · Datos: fueleconomy.gov · Fotos: Wikimedia Commons</p>
                  <div className="footer__copyrights-link">
                    <Link
                    href="/"
                    className="text-gray-500"
                    >
                    Privacidad
                    </Link>
                    <Link
                    href="/"
                    className="text-gray-500"
                    >
                    Términos de uso
                    </Link>
                  </div>
        </div>
      
    </footer>
  )
}

export default Footer
