using Microsoft.AspNetCore.Mvc;

namespace StationsMonitor.Controllers;

public class HomeController : Controller
{
    public IActionResult Index() => View();
}
